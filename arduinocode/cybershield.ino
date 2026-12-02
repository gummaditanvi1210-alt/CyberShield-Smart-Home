#include <WiFi.h>
#include <HTTPClient.h>

const char* WIFI_NAME = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Replace this with your computer's IPv4 address.
// Example: http://192.168.1.5:5000/api/motion
const char* SERVER_URL = "http://YOUR_COMPUTER_IP:5000/api/motion";

const int PIR_PIN = 27;

int previousMotionState = LOW;
unsigned long lastSendTime = 0;
const unsigned long SEND_COOLDOWN = 5000;

void setup() {
  Serial.begin(115200);
  pinMode(PIR_PIN, INPUT);

  WiFi.begin(WIFI_NAME, WIFI_PASSWORD);

  Serial.print("Connecting to Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println();
  Serial.println("Wi-Fi connected.");
  Serial.print("ESP32 IP address: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  int motionState = digitalRead(PIR_PIN);

  if (motionState == HIGH &&
      previousMotionState == LOW &&
      millis() - lastSendTime >= SEND_COOLDOWN) {

    Serial.println("Motion detected.");
    sendMotionEvent();
    lastSendTime = millis();
  }

  previousMotionState = motionState;
  delay(100);
}

void sendMotionEvent() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("Wi-Fi disconnected. Event not sent.");
    return;
  }

  HTTPClient http;
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");

  String payload =
    "{\"event_type\":\"Motion Detected\","
    "\"message\":\"PIR sensor detected movement.\","
    "\"location\":\"Home\"}";

  int responseCode = http.POST(payload);

  Serial.print("Server response code: ");
  Serial.println(responseCode);

  if (responseCode > 0) {
    Serial.println(http.getString());
  }

  http.end();
}