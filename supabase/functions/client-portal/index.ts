// client-portal: the one door through which a client login (a portal user) gets its data.
// A portal login has no row in profiles, so the database gives it nothing of the ERP. This function checks the login,
// reads the data of that one client with the service key, and gives back only what cpcore.js builds:
// the user's own sites, guards (name, code, post, since; never a mobile), attendance, and bills only when allowed.
// cpcore.js is app/cpcore.js, deployed next to this file (the same code builds HR's "See as client" preview).
// Deploy with verify_jwt false: the login is checked here (the token must belong to an active portal user).
import { createClient } from "npm:@supabase/supabase-js@2";
import "./cpcore.js";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const ORIGINS = [...new Set([...(Deno.env.get("ALLOWED_ORIGINS") || "").split(","), "https://app.mirrorhr.pro", "http://localhost:5181"].map((x) => x.trim()).filter(Boolean))];
const IST = 330 * 60000;
const p2 = (n: number) => String(n).padStart(2, "0");
const today = () => new Date(Date.now() + IST).toISOString().slice(0, 10);
const hhmm = (ts: string | null) => { if (!ts) return ""; const d = new Date(new Date(ts).getTime() + IST); return p2(d.getUTCHours()) + ":" + p2(d.getUTCMinutes()); };
const lastDay = (mk: string) => mk + "-" + p2(new Date(Date.UTC(+mk.slice(0, 4), +mk.slice(5, 7), 0)).getUTCDate());

class Err extends Error { status: number; constructor(m: string, status = 400) { super(m); this.status = status; } }
const json = (o: unknown, status: number, h: Record<string, string>) => new Response(JSON.stringify(o), { status, headers: { ...h, "Content-Type": "application/json" } });

// every page of a query (1000 rows a page)
async function pages<T>(q: (a: number, b: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  let out: T[] = [];
  for (let i = 0; i < 200; i++) {
    const r = await q(i * 1000, i * 1000 + 999);
    if (r.error) throw new Err("Could not read the data", 500);
    out = out.concat(r.data || []);
    if (!r.data || r.data.length < 1000) break;
  }
  return out;
}
const store = (cid: string, name: string, cl?: number) => pages<{ data: any }>((a, b) => {
  let q = sb.from("app_store").select("data").eq("client_id", cid).eq("store", name);
  if (cl != null) q = q.eq("data->>cl", String(cl));
  return q.range(a, b);
}).then((r) => r.map((x) => x.data).filter((x) => x && typeof x === "object"));

async function view(req: Request, body: Record<string, unknown>) {
  const tok = (req.headers.get("authorization") || "").replace(/^Bearer /i, "");
  const g = await sb.auth.getUser(tok);
  if (g.error || !g.data.user) throw new Err("Please sign in again", 401);
  const pu = (await sb.from("portal_users").select("*").eq("user_id", g.data.user.id).maybeSingle()).data;
  if (!pu || !pu.active) throw new Err("This login is not active", 403);
  const client = (await sb.from("clients").select("id,name,code,status").eq("id", pu.client_id).maybeSingle()).data;
  if (!client || client.status === "suspended") throw new Err("This login is not active", 403);
  if (pu.must_change) throw new Err("Change your password first", 403);
  const cid = pu.client_id as string, cl = +pu.cl, T = today();
  const mk = typeof body.mk === "string" && /^\d{4}-\d{2}$/.test(body.mk) && body.mk <= T.slice(0, 7) ? body.mk : T.slice(0, 7);

  const cliR = await sb.from("app_store").select("data").eq("client_id", cid).eq("store", "CLCLI").eq("key", "id:" + cl).maybeSingle();
  const cli = cliR.data && cliR.data.data;
  if (!cli || cli.active === false) throw new Err("Your company's service is not active here", 403);
  const [maps, duty, mon, bills, pays, orgR, dg, reqR, usersR] = await Promise.all([
    store(cid, "CLMAP"), store(cid, "CLDUTY", cl), store(cid, "CLMON", cl), store(cid, "CLBILL", cl), store(cid, "CLPAY", cl),
    sb.from("app_store").select("key,data").eq("client_id", cid).eq("store", "ORGS").in("key", ["k:org", "k:address", "k:gstin", "k:bank", "k:pan", "k:stCode", "k:sac", "k:lhPhone", "k:lhEmail", "k:website", "k:invTerms"]),
    sb.from("designations").select("id,num_id,name").eq("client_id", cid),
    sb.from("portal_requests").select("*").eq("client_id", cid).eq("cl", cl).order("id", { ascending: false }).limit(200),
    pu.role === "admin" ? sb.from("portal_users").select("user_id,name,role,sites,bills,last_login,active").eq("client_id", cid).eq("cl", cl) : Promise.resolve({ data: [] }),
  ]);
  const org: Record<string, string> = {};
  (orgR.data || []).forEach((r: any) => { org[r.key.slice(2)] = typeof r.data === "string" ? r.data : ""; });
  if (!org.org) org.org = client.name;
  const dzU: Record<string, number> = {}, dz: Record<string, string> = {};
  (dg.data || []).forEach((d: any) => { dzU[d.id] = d.num_id; dz[d.num_id] = d.name; });

  // the people needed: the guards of this client and the field officers and supervisors of its sites
  const sites = Array.isArray(cli.sl) ? cli.sl : [];
  const boss = new Set<number>([+cli.fo, ...sites.flatMap((s: any) => [+s.fo, +s.sup])].filter(Boolean));
  const ids = new Set<number>([...boss]);
  maps.filter((m: any) => +m.cl === cl).forEach((m: any) => ids.add(+m.emp));
  duty.forEach((x: any) => ids.add(+x.emp));
  const idList = [...ids].filter((n) => Number.isFinite(n) && n > 0);
  const emps: Record<number, any> = {}, uuid: Record<string, number> = {};
  for (let i = 0; i < idList.length; i += 150) {
    const r = await sb.from("employees").select("id,num_id,name,code,mobile,designation_id").eq("client_id", cid).in("num_id", idList.slice(i, i + 150));
    (r.data || []).forEach((e: any) => {
      // a guard's own mobile never leaves the server: only the field officer's and the supervisor's
      emps[e.num_id] = { name: e.name, code: e.code, desig: dzU[e.designation_id] ?? "", mobile: boss.has(+e.num_id) ? e.mobile || "" : "" };
      uuid[e.id] = e.num_id;
    });
  }
  // attendance of the guards: the month asked, and today
  const att: Record<string, { in: string; st: string }> = {};
  const uu = Object.keys(uuid), ranges: [string, string][] = [[mk + "-01", lastDay(mk)]];
  if (T.slice(0, 7) !== mk) ranges.push([T, T]);
  for (let i = 0; i < uu.length; i += 100) {
    for (const [a, b] of ranges) {
      const rows = await pages<any>((x, y) => sb.from("attendance").select("employee_id,work_date,in_time,note").in("employee_id", uu.slice(i, i + 100)).gte("work_date", a).lte("work_date", b).range(x, y));
      rows.forEach((r) => { const n = uuid[r.employee_id]; if (n) att[n + "|" + r.work_date] = { in: hhmm(r.in_time), st: r.note || "" }; });
    }
  }
  // deno-lint-ignore no-explicit-any
  const out = (globalThis as any).cpBuild({
    u: { role: pu.role, sites: pu.sites || [], bills: pu.bills, name: pu.name },
    cli, maps, duty, mon, bills, pays, emps, desigs: dz, att, reqs: reqR.data || [], users: usersR.data || [], org, today: T, mk,
  });
  out.company = client.name;
  return out;
}

Deno.serve(async (req) => {
  const o = req.headers.get("origin") || "";
  const h = { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Vary": "Origin", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return json({ error: "method" }, 405, h);
  if (o && !ORIGINS.includes(o)) return json({ error: "origin" }, 403, h);
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { body = {}; }
  try {
    return json(await view(req, body), 200, h);
  } catch (e) {
    if (e instanceof Err) return json({ error: e.message }, e.status, h);
    console.error(e);
    return json({ error: "Something went wrong" }, 500, h);
  }
});
