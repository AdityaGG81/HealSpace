export async function getMLPrediction(session) {
  try {
    const res = await fetch("http://localhost:8000/predict", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        avgStress: session.avgStress,
        peakStress: session.peakStress,
        intensity: session.intensity,
        safeZoneUses: session.safeZoneUses,
        readiness: session.reflectionAnswers?.readinessNextSession || 3,
        technique: session.reflectionAnswers?.managementTechnique || "breathing",
        scenario: session.scenario || "crowd"
      })
    });

    const data = await res.json();
    return data.recommendedIntensity ?? session.intensity;

  } catch (err) {
    console.warn("ML service failed, fallback used");
    return session.intensity; // fallback
  }
}