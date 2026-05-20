/*
 * ============================================================
 *  Smart Plant Watering System — Arduino Firmware
 * ============================================================
 *  Hardware:
 *    - Arduino Uno / Nano  (or ESP32 / NodeMCU)
 *    - Capacitive Soil-Moisture Sensor  → A0
 *    - DHT11 Temperature & Humidity     → D2
 *    - 5 V Relay (controls water pump)  → D7
 *    - OLED 128×64 SSD1306 (optional)   → I²C (SDA=A4, SCL=A5)
 *    - ESP8266 WiFi module (if Uno)      → Software Serial TX=D10, RX=D11
 *
 *  Data flow:
 *    Sensor readings → Firebase Realtime DB  (via ESP8266 AT commands)
 *                    → Serial monitor (for Python bridge fallback)
 *
 *  Libraries required (install via Library Manager):
 *    - DHT sensor library  (Adafruit)
 *    - Adafruit Unified Sensor
 *    - Adafruit SSD1306
 *    - Adafruit GFX
 *    - SoftwareSerial (built-in)
 * ============================================================
 */

#include <DHT.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <SoftwareSerial.h>

// ── Pin Definitions ──────────────────────────────────────────
#define SOIL_SENSOR_PIN   A0   // Analog soil moisture sensor
#define DHT_PIN           2    // DHT11 data pin
#define RELAY_PIN         7    // Relay IN → pump
#define DHT_TYPE          DHT11

// ── OLED ─────────────────────────────────────────────────────
#define SCREEN_WIDTH  128
#define SCREEN_HEIGHT  64
#define OLED_RESET     -1      // share Arduino reset
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);

// ── ESP8266 (Software Serial) ─────────────────────────────────
SoftwareSerial esp(10, 11); // RX, TX

// ── Firebase Config ───────────────────────────────────────────
// ⚠️  Replace these with your own project values
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
const char* FIREBASE_HOST = "YOUR_PROJECT_ID.firebaseio.com";
const char* FIREBASE_AUTH = "YOUR_DATABASE_SECRET";   // or leave "" for open rules

// ── Thresholds ────────────────────────────────────────────────
const int   DRY_THRESHOLD     = 500;   // ADC value (0–1023); above = dry
const int   PUMP_ON_SECONDS   = 5;     // how long to run pump per cycle
const long  READ_INTERVAL_MS  = 30000; // sensor read every 30 s
const long  PUSH_INTERVAL_MS  = 60000; // Firebase push every 60 s

// ── Globals ───────────────────────────────────────────────────
DHT dht(DHT_PIN, DHT_TYPE);

unsigned long lastReadTime   = 0;
unsigned long lastPushTime   = 0;
unsigned long lastWateredEpoch = 0; // updated each time pump runs
bool          pumpRunning    = false;

int   soilRaw        = 0;
int   soilPercent    = 0;
float temperature    = 0.0;
float humidity       = 0.0;

// ── Helpers ───────────────────────────────────────────────────

/** Map raw ADC → 0-100 % moisture (invert: high ADC = dry) */
int toMoisturePercent(int raw) {
  // Calibrate: dry ~820, submerged ~340 (adjust to your sensor)
  raw = constrain(raw, 340, 820);
  return map(raw, 820, 340, 0, 100);
}

void showOLED(String line1, String line2 = "", String line3 = "") {
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);

  display.setTextSize(1);
  display.setCursor(0, 0);
  display.println("Smart Plant System");
  display.drawLine(0, 10, 128, 10, SSD1306_WHITE);

  display.setTextSize(1);
  display.setCursor(0, 15);
  display.println(line1);
  display.setCursor(0, 30);
  display.println(line2);
  display.setCursor(0, 45);
  display.println(line3);

  display.display();
}

// ── ESP8266 AT Commands ───────────────────────────────────────

void espSend(const String& cmd, unsigned long timeout = 2000) {
  esp.println(cmd);
  unsigned long start = millis();
  while (millis() - start < timeout) {
    while (esp.available()) {
      Serial.write(esp.read());
    }
  }
}

bool espWaitFor(const String& response, unsigned long timeout = 5000) {
  String buf = "";
  unsigned long start = millis();
  while (millis() - start < timeout) {
    while (esp.available()) {
      char c = esp.read();
      buf += c;
      Serial.write(c);
      if (buf.indexOf(response) != -1) return true;
    }
  }
  return false;
}

bool initWiFi() {
  Serial.println("[WiFi] Initialising ESP8266...");
  espSend("AT+RST", 3000);
  delay(1000);
  espSend("AT+CWMODE=1");
  espWaitFor("OK");

  String connectCmd = "AT+CWJAP=\"";
  connectCmd += WIFI_SSID;
  connectCmd += "\",\"";
  connectCmd += WIFI_PASSWORD;
  connectCmd += "\"";
  espSend(connectCmd, 1000);
  bool ok = espWaitFor("WIFI GOT IP", 15000);
  if (ok) Serial.println("[WiFi] Connected!");
  else    Serial.println("[WiFi] Connection failed.");
  return ok;
}

bool pushToFirebase(int moisture, float temp, float hum, bool pump, unsigned long wateredTs) {
  // Build JSON payload
  String body = "{";
  body += "\"soilMoisture\":" + String(moisture) + ",";
  body += "\"temperature\":"  + String(temp, 1)  + ",";
  body += "\"humidity\":"     + String(hum, 1)   + ",";
  body += "\"pumpStatus\":"   + String(pump ? "true" : "false") + ",";
  body += "\"lastWatered\":"  + String(wateredTs) + ",";
  body += "\"updatedAt\":"    + String(millis() / 1000);
  body += "}";

  int bodyLen = body.length();

  // Open TCP to Firebase
  String hostStr = String(FIREBASE_HOST);
  String connectCmd = "AT+CIPSTART=\"TCP\",\"" + hostStr + "\",443";
  espSend(connectCmd, 1000);
  if (!espWaitFor("OK", 6000)) return false;

  // Build HTTP PUT request
  String path = "/plant_data/latest.json";
  if (strlen(FIREBASE_AUTH) > 0) path += "?auth=" + String(FIREBASE_AUTH);

  String req = "PUT " + path + " HTTP/1.1\r\n";
  req += "Host: " + hostStr + "\r\n";
  req += "Content-Type: application/json\r\n";
  req += "Content-Length: " + String(bodyLen) + "\r\n";
  req += "Connection: close\r\n\r\n";
  req += body;

  espSend("AT+CIPSEND=" + String(req.length()), 1000);
  espWaitFor(">");
  espSend(req, 1000);
  bool sent = espWaitFor("SEND OK", 5000);
  espSend("AT+CIPCLOSE");
  return sent;
}

// Also emit JSON on Serial so Python bridge can pick it up
void printSerialJSON(int moisture, float temp, float hum, bool pump, unsigned long wateredTs) {
  Serial.print("{\"soilMoisture\":");
  Serial.print(moisture);
  Serial.print(",\"temperature\":");
  Serial.print(temp, 1);
  Serial.print(",\"humidity\":");
  Serial.print(hum, 1);
  Serial.print(",\"pumpStatus\":");
  Serial.print(pump ? "true" : "false");
  Serial.print(",\"lastWatered\":");
  Serial.print(wateredTs);
  Serial.println("}");
}

// ── Pump Control ──────────────────────────────────────────────

void runPump() {
  Serial.println("[Pump] Starting pump...");
  showOLED("WATERING...", "Pump ON", String(PUMP_ON_SECONDS) + " seconds");
  digitalWrite(RELAY_PIN, HIGH);   // energise relay → pump ON
  pumpRunning = true;
  delay((long)PUMP_ON_SECONDS * 1000);
  digitalWrite(RELAY_PIN, LOW);    // de-energise relay → pump OFF
  pumpRunning = false;
  lastWateredEpoch = millis() / 1000;
  Serial.println("[Pump] Done.");
}

// ── Setup ─────────────────────────────────────────────────────
void setup() {
  Serial.begin(9600);
  esp.begin(9600);

  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, LOW);   // ensure pump is OFF at start

  dht.begin();

  // OLED
  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("[OLED] init failed — continuing without display");
  }
  display.clearDisplay();
  display.display();
  showOLED("Smart Plant", "System v1.0", "Initialising...");

  Serial.println("=== Smart Plant Watering System ===");
  Serial.println("[Setup] Sensors initialised.");

  // WiFi (non-blocking — if no ESP8266 attached, this gracefully times out)
  bool wifiOk = initWiFi();
  if (wifiOk) {
    showOLED("WiFi Connected", WIFI_SSID, "Firebase ready");
  } else {
    showOLED("WiFi FAILED", "Serial mode", "only");
  }
  delay(2000);
}

// ── Loop ──────────────────────────────────────────────────────
void loop() {
  unsigned long now = millis();

  // ── Read sensors every READ_INTERVAL_MS ──────────────────────
  if (now - lastReadTime >= READ_INTERVAL_MS || lastReadTime == 0) {
    lastReadTime = now;

    soilRaw     = analogRead(SOIL_SENSOR_PIN);
    soilPercent = toMoisturePercent(soilRaw);
    temperature = dht.readTemperature();   // Celsius
    humidity    = dht.readHumidity();

    // Guard against NaN from DHT read failure
    if (isnan(temperature)) temperature = -1.0;
    if (isnan(humidity))    humidity    = -1.0;

    Serial.println("── Sensor Reading ──────────────────");
    Serial.print("  Soil Moisture : "); Serial.print(soilPercent); Serial.println(" %");
    Serial.print("  Temperature   : "); Serial.print(temperature, 1); Serial.println(" °C");
    Serial.print("  Humidity      : "); Serial.print(humidity, 1); Serial.println(" %");
    Serial.print("  Raw ADC       : "); Serial.println(soilRaw);

    // ── Watering decision ────────────────────────────────────────
    bool needsWater = (soilRaw > DRY_THRESHOLD);   // dry plant
    if (needsWater && !pumpRunning) {
      Serial.println("[Decision] Soil is DRY → watering!");
      runPump();
    } else if (!needsWater) {
      Serial.println("[Decision] Soil is moist — no watering needed.");
    }

    // ── Update OLED ───────────────────────────────────────────────
    String line1 = "Moist: " + String(soilPercent) + "% Temp:" + String((int)temperature) + "C";
    String line2 = "Humid: " + String((int)humidity) + "%";
    String line3 = pumpRunning ? "Pump: ON" : (needsWater ? "Pump: Just ran" : "Pump: OFF");
    showOLED(line1, line2, line3);

    // ── Serial JSON output (for Python bridge) ───────────────────
    printSerialJSON(soilPercent, temperature, humidity, pumpRunning, lastWateredEpoch);
  }

  // ── Push to Firebase every PUSH_INTERVAL_MS ──────────────────
  if (now - lastPushTime >= PUSH_INTERVAL_MS || lastPushTime == 0) {
    lastPushTime = now;
    bool pushed = pushToFirebase(soilPercent, temperature, humidity, pumpRunning, lastWateredEpoch);
    if (pushed) Serial.println("[Firebase] Data pushed OK.");
    else        Serial.println("[Firebase] Push failed (no WiFi or offline mode).");
  }

  delay(500);
}
