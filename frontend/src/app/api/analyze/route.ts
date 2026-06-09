export const maxDuration = 300; // 5 min — Next.js serverless timeout

export async function POST(request: Request) {
  const formData = await request.formData();

  const res = await fetch("http://localhost:8000/api/analyze", {
    method: "POST",
    body: formData,
    // no signal / AbortController — let it run to completion
  });

  const json = await res.json();
  return Response.json(json, { status: res.status });
}
