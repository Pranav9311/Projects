#include <ArduinoBLE.h>
#include <Arduino_LSM6DS3.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// OLED
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET 2
#define OLED_DC    3
#define OLED_CS    4
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &SPI,OLED_DC, OLED_RESET, OLED_CS);

// BLE
BLEService homeService("180A");
BLECharacteristic commandChar("2A57", BLEWrite, 50);   // Pi → Arduino
BLECharacteristic responseChar("2A58", BLENotify, 20); // Arduino → Pi

// IMU / Gesture
float thresholdUp = -2.0;
float thresholdDown = 2.0;
unsigned long lastTrigger = 0;
unsigned long debounceDelay = 800;
bool gestureActive = false;
String currentCommand = "";

// OLED helper
void showOLED(String line1, String line2 = "", int size = 2) {
  display.clearDisplay();
  display.setTextSize(size);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 20);
  display.println(line1);
  if (line2 != "") {
    display.setCursor(0, 45);
    display.println(line2);
  }
  display.display();
}

// Setup 
void setup() {
  Serial.begin(9600);
  while (!Serial);

  if (!display.begin(SSD1306_SWITCHCAPVCC)) {
    Serial.println("OLED init failed");
    while (1);
  }
  showOLED("Starting...");

  if (!IMU.begin()) {
    Serial.println("IMU init failed");
    showOLED("IMU Error!");
    while (1);
  }

  if (!BLE.begin()) {
    Serial.println("BLE failed");
    showOLED("BLE Error!");
    while (1);
  }

  BLE.setLocalName("NanoGesture");
  BLE.setAdvertisedService(homeService);
  homeService.addCharacteristic(commandChar);
  homeService.addCharacteristic(responseChar);
  BLE.addService(homeService);
  BLE.advertise();

  Serial.println("BLE ready — waiting for Pi");
  showOLED("Waiting for", "command...");
}

// Loop
void loop() {
  BLEDevice central = BLE.central();

  if (central) {
    Serial.print("Connected to ");
    Serial.println(central.address());
    showOLED("Connected", "Waiting cmd");

    while (central.connected()) {

      // receive command from Pi 
      if (commandChar.written()) {
        int len = commandChar.valueLength();
        char buf[51];
        memcpy(buf, commandChar.value(), len);
        buf[len] = '\0';
        currentCommand = String(buf);

        Serial.print("Command: ");
        Serial.println(currentCommand);
        showOLED("Cmd:", currentCommand);
        delay(800);

        gestureActive = true;
        showOLED(currentCommand, "Do gesture");
      }

      // gesture detection 
      if (gestureActive && IMU.accelerationAvailable()) {
        float x, y, z;
        IMU.readAcceleration(x, y, z);
        unsigned long now = millis();

        if (y < thresholdUp && (now - lastTrigger > debounceDelay)) {
          const char msg[] = "YES";
          responseChar.writeValue((const uint8_t*)msg, strlen(msg));
          Serial.println("⬆️  YES gesture sent");
          showOLED("YES", currentCommand);
          lastTrigger = now;
          gestureActive = false;
          showOLED("Waiting for", "next cmd");
        }
        else if (y > thresholdDown && (now - lastTrigger > debounceDelay)) {
          const char msg[] = "NO";
          responseChar.writeValue((const uint8_t*)msg, strlen(msg));
          Serial.println("⬇️  NO gesture sent");
          showOLED("NO", currentCommand);
          lastTrigger = now;
          gestureActive = false;
          showOLED("Waiting for", "next cmd");
        }
        delay(100);
      }
    }

    Serial.println("Disconnected from Pi");
    showOLED("Disconnected");
    gestureActive = false;
  }
}

