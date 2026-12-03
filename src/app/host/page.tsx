"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DEFAULT_SETTINGS } from "@/components/SettingsForm";
import { api, ApiError, store } from "@/lib/client";

// Randomize only when a new-room form mounts in the browser, not during server rendering.
const SettingsForm = dynamic(() => import("@/components/SettingsForm").then((m) => m.SettingsForm), {
  ssr: false,
  loading: () => <p role="status">질문을 고르는 중이에요…</p>,
});

const ADMIN_KEY = "kn-admin";
type CheckResult = "ok" | "unset" | { error: string };
async function checkKey(k: string): Promise<CheckResult> {
  try {
    await api("/api/admin/check", { method: "POST", json: {}, headers: { "x-admin-key": k } });
    return "ok";
  } catch (e) {
    if (e instanceof ApiError && e.status === 503) return "unset";
    return { error: (e as Error).message };
  }
}

export default function CreateRoom() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  // Only the owner (who knows KN_ADMIN_KEY) may create rooms: gate the form behind the key.
  const [gate, setGate] = useState<"checking" | "locked" | "open" | "unset">("checking");
  const [keyInput, setKeyInput] = useState("");
  const [gateErr, setGateErr] = useState("");
  const [adminKey, setAdminKey] = useState("");
  const apply = (k: string, r: CheckResult) => {
    if (r === "ok") {
      store.set(ADMIN_KEY, k);
      setAdminKey(k);
      setGate("open");
    } else if (r === "unset") setGate("unset");
    else {
      store.del(ADMIN_KEY);
      setGate("locked");
      if (k) setGateErr(r.error);
    }
  };
  useEffect(() => {
    const k = store.get<string>(ADMIN_KEY) ?? "";
    void checkKey(k).then((r) => apply(k, r));
  }, []);
  const [health, setHealth] = useState<{ storage: string; envNamesSeen?: string[] } | null>(null);
  useEffect(() => {
    let alive = true;
    api<{ storage: string; envNamesSeen?: string[] }>("/api/health")
      .then((h) => alive && setHealth(h))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  if (gate !== "open")
    return (
      <main className="create">
        <header className="home-top">
          <Link href="/" className="logo">
            끄적<em>누구</em>
          </Link>
          <span className="hand">진행자 전용</span>
        </header>
        {gate === "checking" && <p role="status">확인하는 중이에요…</p>}
        {gate === "unset" && (
          <div className="notice" role="status">
            <b>방 만들기 열쇠가 아직 없어요</b> 배포 환경변수에 <code>KN_ADMIN_KEY</code>를 추가하고 다시 배포해 주세요.
          </div>
        )}
        {gate === "locked" && (
          <form
            className="card create-card"
            onSubmit={(e) => {
              e.preventDefault();
              setGateErr("");
              const k = keyInput.trim();
              if (k) void checkKey(k).then((r) => apply(k, r));
            }}
          >
            <h1 className="create-title">방은 진행자만 만들 수 있어요</h1>
            <p className="lead">참가자는 QR을 찍거나 방 코드로 들어와 주세요.</p>
            <input
              type="password"
              className="nick-input"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="진행자 열쇠"
              aria-label="진행자 열쇠"
              autoComplete="off"
              autoFocus
            />
            {gateErr && <p className="err">{gateErr}</p>}
            <button className="btn primary big" disabled={!keyInput.trim()}>
              확인
            </button>
          </form>
        )}
      </main>
    );
  return (
    <main className="create">
      <header className="home-top">
        <Link href="/" className="logo">
          끄적<em>누구</em>
        </Link>
        <span className="hand">진행자 준비</span>
      </header>
      <h1 className="create-title">
        오늘 모임에 맞는 <mark>질문 세 개</mark>만 고르면 끝.
      </h1>
      <p className="lead">방은 2시간 동안 열려 있고, 끝내기를 누르면 그림과 답이 바로 지워져요.</p>
      {health?.storage === "memory" && (
        <div className="notice" role="status">
          <b>저장소 미연결</b> 이 배포에서 Upstash Redis를 찾지 못했어요. Vercel 프로젝트 → Storage에서 Upstash for Redis를 이 프로젝트(Production 포함)에 연결한 뒤
          Redeploy 해 주세요.
          {health.envNamesSeen && health.envNamesSeen.length > 0 && <> (보이는 변수 이름: {health.envNamesSeen.join(", ")})</>}
        </div>
      )}
      <div className="card create-card">
        <SettingsForm
          initial={DEFAULT_SETTINGS}
          randomizeQuestions
          submitLabel="이대로 방 열기"
          busy={busy}
          onSubmit={async (settings) => {
            setBusy(true);
            setErr("");
            try {
              const r = await api<{ code: string; hostToken: string }>("/api/rooms", { method: "POST", json: { settings }, headers: { "x-admin-key": adminKey } });
              store.set(`kn-host:${r.code}`, r.hostToken);
              router.push(`/host/${r.code}`);
            } catch (e) {
              if (e instanceof ApiError && e.status === 401) {
                store.del(ADMIN_KEY);
                setGate("locked");
              }
              setErr((e as Error).message);
              setBusy(false);
            }
          }}
        />
        {err && <p className="err">{err}</p>}
      </div>
      <footer className="credit">만든 사람 · 양○○ (애즈몽)</footer>
    </main>
  );
}
