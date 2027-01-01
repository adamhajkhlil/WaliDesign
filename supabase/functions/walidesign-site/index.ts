import "jsr:@supabase/functions-js/edge-runtime.d.ts";
Deno.serve((req: Request) => {
  const incoming = new URL(req.url);
  const destination = new URL("https://adamhajkhlil.github.io/WaliDesign/");
  if (incoming.searchParams.has("admin")) destination.searchParams.set("admin", "1");
  return Response.redirect(destination, 302);
});
