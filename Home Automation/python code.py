import os, re, time, json, sys, asyncio
import RPi.GPIO as GPIO
import speech_recognition as sr
from bleak import BleakClient, BleakScanner


# CONFIGURATION
DEVICE_NAME = "NanoGesture"      # Arduino BLE name
COMMAND_UUID = "2A57"            # Pi → Arduino write
RESPONSE_UUID = "2A58"           # Arduino → Pi notify
COMMANDS_JSON = "commands.json"

MIC_INDEX = 1    
LISTEN_TIMEOUT = 6
PHRASE_TIME_LIMIT = 5
AMBIENT_NOISE_SEC = 0.6          # calibrate mic

NUM_WORDS = {
    "one": 1, "1": 1,
    "two": 2, "to": 2, "too": 2, "2": 2,
    "three": 3, "tree": 3, "3": 3
}

# LOAD COMMANDS.JSON
if not os.path.exists(COMMANDS_JSON):
    print(f" {COMMANDS_JSON} missing.")
    sys.exit(1)

with open(COMMANDS_JSON) as f:
    COMMANDS = json.load(f)

# GPIO SETUP
GPIO.setmode(GPIO.BCM)
GPIO.setwarnings(False)

for key, info in COMMANDS.items():
    pin = info.get("gpio")
    if isinstance(pin, int):
        GPIO.setup(pin, GPIO.OUT)
        GPIO.output(pin, GPIO.LOW)


# SPEECH RECOGNITION SETUP
recognizer = sr.Recognizer()

def clean_text(t: str):
    return re.sub(r"[^a-z0-9 ]+", " ", t.lower()).strip()

def parse_voice(text):
    """
    Convert text → (device_key, action)
    Example: "light one on" → ("light1", "on")
    """
    t = clean_text(text)

    # action
    action = None
    if "on" in t:
        action = "on"
    if "off" in t:
        action = "off"

    # device detection
    device = None

    # Light X
    if "light" in t:
        idx = None
        for word, number in NUM_WORDS.items():
            if word in t.split():
                idx = number
                break
        if idx and f"light{idx}" in COMMANDS:
            device = f"light{idx}"

    # Fan
    if "fan" in t and "fan" in COMMANDS:
        device = "fan"

    # fallback: match display name
    if not device:
        for k, info in COMMANDS.items():
            if info["display"].lower() in t:
                device = k
                break

    if device and action:
        return device, action
    return None, None

def recognize_speech():
    """Record + recognize speech → text."""
    try:
        with sr.Microphone(device_index=MIC_INDEX) as source:
            recognizer.adjust_for_ambient_noise(source, AMBIENT_NOISE_SEC)
            print("\n🎤 Speak now...")
            audio = recognizer.listen(source, timeout=LISTEN_TIMEOUT, phrase_time_limit=PHRASE_TIME_LIMIT)

        try:
            text = recognizer.recognize_google(audio)
            print("You said:", text)
            return text
        except:
            print("Could not understand speech.")
            return None

    except sr.WaitTimeoutError:
        print("⌛ No speech detected.")
        return None
    except Exception as e:
        print("Mic error:", e)
        return None


# GPIO ACTIONS

def perform_action(cmd):
    """Perform GPIO ON/OFF after YES gesture."""
    for key, info in COMMANDS.items():
        if cmd == info["short_on"]:
            if isinstance(info["gpio"], int):
                GPIO.output(info["gpio"], GPIO.HIGH)
            print(f"{info['display']} → ON")
        elif cmd == info["short_off"]:
            if isinstance(info["gpio"], int):
                GPIO.output(info["gpio"], GPIO.LOW)
            print(f"{info['display']} → OFF")

# BLE + GESTURE SYSTEM
gesture_result = None

def ble_notify(sender, data):
    global gesture_result
    try:
        gesture_result = data.decode().strip()
        print(f"📩 Gesture received: {gesture_result}")
    except:
        pass

async def connect_ble():
    print(" Scanning for Arduino...")
    while True:
        devices = await BleakScanner.discover()
        for d in devices:
            if d.name == DEVICE_NAME:
                print(f"Found {DEVICE_NAME} ({d.address})")
                client = BleakClient(d.address)
                await client.connect()
                print("BLE Connected!")
                return client
        await asyncio.sleep(1)

async def send_cmd_wait(client, cmd):
    """Send command → wait for YES/NO gesture."""
    global gesture_result
    gesture_result = None

    print(f"Sending BLE command: {cmd}")
    await client.write_gatt_char(COMMAND_UUID, cmd.encode())

    start = time.time()
    while time.time() - start < 12:
        if gesture_result in ["YES", "NO"]:
            return gesture_result
        await asyncio.sleep(0.2)

    return "NO RESPONSE"

# MAIN LOOP
async def main():
    client = await connect_ble()
    await client.start_notify(RESPONSE_UUID, ble_notify)

    print("\n READY — Say commands like:")
    print("   • light one on")
    print("   • fan off")
    print("   • light three on")

    while True:
        text = recognize_speech()
        if not text:
            continue

        device, action = parse_voice(text)
        if not device:
            print("Command not understood.")
            continue

        info = COMMANDS[device]
        cmd = info["short_on"] if action == "on" else info["short_off"]

        # BLE + gesture
        gesture = await send_cmd_wait(client, cmd)

        if gesture == "YES":
            perform_action(cmd)
        else:
            print("Cancelled by gesture.")

try:
    asyncio.run(main())
except KeyboardInterrupt:
    print("\n Exiting...")
finally:
    GPIO.cleanup()
    print("✅ GPIO cleanup complete.")

