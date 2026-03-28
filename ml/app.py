from fastapi import FastAPI
import joblib
import numpy as np

app = FastAPI()

model = joblib.load("model.pkl")
le_tech = joblib.load("le_tech.pkl")
le_scen = joblib.load("le_scen.pkl")

def clamp(val, min_val, max_val):
    return max(min_val, min(max_val, val))

@app.post("/predict")
def predict(data: dict):
    try:
        technique = le_tech.transform([data["technique"]])[0]
        scenario = le_scen.transform([data["scenario"]])[0]

        features = np.array([[
            data["avgStress"],
            data["peakStress"],
            data["intensity"],
            data["safeZoneUses"],
            data["readiness"],
            technique,
            scenario
        ]])

        prediction = model.predict(features)[0]
        prediction = int(clamp(prediction, 10, 100))

        return {"recommendedIntensity": prediction}

    except Exception as e:
        return {"error": str(e)}