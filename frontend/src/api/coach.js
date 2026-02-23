export async function generateCoachPlan(token, data) {
  const res = await fetch("http://127.0.0.1:8000/ai/coach/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  return await res.json();
}
