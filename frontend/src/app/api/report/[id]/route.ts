export const maxDuration = 60;

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const res = await fetch(`http://localhost:8000/api/report/${params.id}`);
  const json = await res.json();
  return Response.json(json, { status: res.status });
}
