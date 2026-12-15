const byte buttonPins[] = {2, 3, 4, 5, 6};
const char* noteNames[] = {"C", "D", "E", "F", "G"};
const float baseFrequencies[] = {130.81, 146.83, 164.81, 174.61, 196.00};
const byte buzzerPin = 9;
const byte octavePin = A0;

bool buttonDown[5] = {false, false, false, false, false};
unsigned long lastPress[5] = {0, 0, 0, 0, 0};

void setup() {
    Serial.begin(9600);
    for (byte i = 0; i < 5; i++) {
        pinMode(buttonPins[i], INPUT_PULLUP);
    }
    pinMode(buzzerPin, OUTPUT);
}

void loop() {
    int potValue = analogRead(octavePin);
    int octave = potValue < 341 ? 3 : (potValue < 683 ? 4 : 5);
    int multiplier = octave == 3 ? 1 : (octave == 4 ? 2 : 4);

    for (byte i = 0; i < 5; i++) {
        bool pressed = digitalRead(buttonPins[i]) == LOW;

        if (pressed && !buttonDown[i] && millis() - lastPress[i] > 50) {
            buttonDown[i] = true;
            lastPress[i] = millis();

            float frequency = baseFrequencies[i] * multiplier;
            tone(buzzerPin, (unsigned int)frequency, 250);

            Serial.print("{\"note_name\":\"");
            Serial.print(noteNames[i]);
            Serial.print(octave);
            Serial.print("\",\"frequency_hz\":");
            Serial.print(frequency, 2);
            Serial.print(",\"octave\":");
            Serial.print(octave);
            Serial.print(",\"pot_value\":");
            Serial.print(potValue);
            Serial.print(",\"device_elapsed_ms\":");
            Serial.print(millis());
            Serial.println("}");
        }

        if (!pressed) {
            buttonDown[i] = false;
        }
    }

    delay(5);
}
