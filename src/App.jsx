import { useState, useEffect, useCallback, useRef } from "react";

const ENTRY_FEE = 0.01;
const PLATFORM_FEE_PCT = 5;

// Simulated wallets
const WALLETS = [
  { addr: "0x7a23...f4e1", name: "You", bal: 2.5 },
  { addr: "0x3b91...c8d2", name: "Alice", bal: 1.8 },
  { addr: "0x9f44...a7b3", name: "Bob", bal: 3.1 },
  { addr: "0xd1e8...52c9", name: "Carol", bal: 0.9 },
  { addr: "0x62f0...1da4", name: "Dave", bal: 1.4 },
];

function shortAddr(a) { return a; }

function Particle({ x, y, color, delay }) {
  return (
    <div
      style={{
        position: "fixed", left: x, top: y,
        width: 8, height: 8, borderRadius: "50%",
        backgroundColor: color, pointerEvents: "none",
        animation: `confetti 1.5s ease-out ${delay}s forwards`,
        zIndex: 9999,
      }}
    />
  );
}

export default function LotteryDApp() {
  const [connected, setConnected] = useState(false);
  const [players, setPlayers] = useState([]);
  const [round, setRound] = useState(1);
  const [state, setState] = useState("OPEN");
  const [lastWinner, setLastWinner] = useState(null);
  const [lastPrize, setLastPrize] = useState(0);
  const [history, setHistory] = useState([]);
  const [toast, setToast] = useState(null);
  const [accFees, setAccFees] = useState(0);
  const [particles, setParticles] = useState([]);
  const [spinning, setSpinning] = useState(false);
  const [spinIdx, setSpinIdx] = useState(-1);
  const [tab, setTab] = useState("play"); // play | admin | history
  const [balance, setBalance] = useState(WALLETS[0].bal);
  const spinRef = useRef(null);

  const pool = players.length * ENTRY_FEE;

  const showToast = useCallback((msg, type = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const fireConfetti = useCallback(() => {
    const colors = ["#FF6B35", "#FFD700", "#00E5A0", "#7B68EE", "#FF4081"];
    const ps = [];
    for (let i = 0; i < 50; i++) {
      ps.push({
        id: i,
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight * 0.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        delay: Math.random() * 0.5,
      });
    }
    setParticles(ps);
    setTimeout(() => setParticles([]), 2500);
  }, []);

  const handleConnect = () => {
    setConnected(true);
    showToast("Wallet connected!", "success");
  };

  const handleEnter = () => {
    if (state !== "OPEN") return showToast("Lottery is not open", "error");
    if (balance < ENTRY_FEE) return showToast("Insufficient balance", "error");
    if (players.filter(p => p.addr === WALLETS[0].addr).length >= 3)
      return showToast("Max 3 entries per round", "error");

    setBalance(b => +(b - ENTRY_FEE).toFixed(4));
    setPlayers(prev => [...prev, { ...WALLETS[0], entered: Date.now() }]);
    showToast(`Entered round ${round}! -${ENTRY_FEE} ETH`, "success");
  };

  const handleBotEnter = () => {
    const available = WALLETS.slice(1).filter(
      w => players.filter(p => p.addr === w.addr).length < 2
    );
    if (available.length === 0) return;
    const bot = available[Math.floor(Math.random() * available.length)];
    setPlayers(prev => [...prev, { ...bot, entered: Date.now() }]);
    showToast(`${bot.name} joined the lottery!`, "info");
  };

  const handlePickWinner = () => {
    if (players.length < 3) return showToast("Need at least 3 players", "error");
    setState("CALCULATING");
    setSpinning(true);

    const winIdx = Math.floor(Math.random() * players.length);
    let tick = 0;
    const totalTicks = 25 + Math.floor(Math.random() * 10);

    spinRef.current = setInterval(() => {
      setSpinIdx(tick % players.length);
      tick++;
      if (tick >= totalTicks) {
        clearInterval(spinRef.current);
        setSpinIdx(winIdx);
        setTimeout(() => {
          const winner = players[winIdx];
          const fee = +(pool * PLATFORM_FEE_PCT / 100).toFixed(6);
          const prize = +(pool - fee).toFixed(6);

          setLastWinner(winner);
          setLastPrize(prize);
          setAccFees(prev => +(prev + fee).toFixed(6));
          setHistory(prev => [...prev, { round, winner: winner.name, addr: winner.addr, prize, players: players.length }]);

          if (winner.addr === WALLETS[0].addr) {
            setBalance(b => +(b + prize).toFixed(4));
          }

          fireConfetti();
          showToast(`${winner.name} wins ${prize} ETH!`, "success");

          setPlayers([]);
          setRound(r => r + 1);
          setState("OPEN");
          setSpinning(false);
          setSpinIdx(-1);
        }, 800);
      }
    }, 80 + tick * 4);
  };

  const handleWithdraw = () => {
    if (accFees <= 0) return showToast("No fees to withdraw", "error");
    const amount = accFees;
    setBalance(b => +(b + amount).toFixed(4));
    setAccFees(0);
    showToast(`Withdrew ${amount} ETH in fees`, "success");
  };

  useEffect(() => {
    return () => { if (spinRef.current) clearInterval(spinRef.current); };
  }, []);

  // --- Styles ---
  const font = "'JetBrains Mono', 'Fira Code', monospace";
  const bg = "#0a0e17";
  const card = "#111827";
  const border = "#1e293b";
  const accent = "#00E5A0";
  const accentDim = "#00E5A033";
  const text1 = "#f1f5f9";
  const text2 = "#94a3b8";
  const danger = "#ef4444";
  const warn = "#f59e0b";

  if (!connected) {
    return (
      <div style={{ minHeight: "100vh", background: bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: font }}>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&display=swap');
          @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }
          @keyframes confetti { 0% { opacity:1; transform: translateY(0) rotate(0deg) scale(1); } 100% { opacity:0; transform: translateY(400px) rotate(720deg) scale(0); } }
          @keyframes slideUp { from { opacity:0; transform: translateY(20px); } to { opacity:1; transform: translateY(0); } }
          @keyframes glow { 0%,100% { box-shadow: 0 0 20px ${accentDim}; } 50% { box-shadow: 0 0 40px ${accent}66; } }
        `}</style>
        <div style={{ textAlign: "center", animation: "slideUp 0.6s ease" }}>
          <div style={{ fontSize: 56, marginBottom: 8 }}>🎰</div>
          <h1 style={{ color: text1, fontSize: 28, fontWeight: 700, margin: "0 0 8px" }}>Lottery DApp</h1>
          <p style={{ color: text2, fontSize: 13, margin: "0 0 32px", maxWidth: 300 }}>
            Decentralized lottery on Ethereum. Enter for 0.01 ETH, win the pool.
          </p>
          <button
            onClick={handleConnect}
            style={{
              background: accent, color: "#0a0e17", border: "none", padding: "14px 40px",
              borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: "pointer",
              fontFamily: font, letterSpacing: "0.5px", animation: "glow 2s ease-in-out infinite",
            }}
          >
            Connect Wallet
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: bg, fontFamily: font, color: text1, padding: "20px 16px" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&display=swap');
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }
        @keyframes confetti { 0% { opacity:1; transform: translateY(0) rotate(0deg) scale(1); } 100% { opacity:0; transform: translateY(400px) rotate(720deg) scale(0); } }
        @keyframes slideUp { from { opacity:0; transform: translateY(20px); } to { opacity:1; transform: translateY(0); } }
        @keyframes glow { 0%,100% { box-shadow: 0 0 20px ${accentDim}; } 50% { box-shadow: 0 0 40px ${accent}66; } }
        @keyframes spin-highlight { 0% { background: ${accent}22; } 50% { background: ${accent}44; } 100% { background: ${accent}22; } }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: ${bg}; }
        ::-webkit-scrollbar-thumb { background: ${border}; border-radius: 4px; }
      `}</style>

      {particles.map(p => <Particle key={p.id} {...p} />)}

      {toast && (
        <div style={{
          position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)",
          background: toast.type === "success" ? "#065f46" : toast.type === "error" ? "#7f1d1d" : "#1e3a5f",
          color: text1, padding: "10px 20px", borderRadius: 8, fontSize: 12, fontWeight: 500,
          zIndex: 10000, animation: "slideUp 0.3s ease", border: `1px solid ${toast.type === "success" ? accent : toast.type === "error" ? danger : "#3b82f6"}`,
          maxWidth: 360,
        }}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ maxWidth: 600, margin: "0 auto 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 24 }}>🎰</span>
          <span style={{ fontSize: 16, fontWeight: 700 }}>Lottery</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 11, color: text2 }}>{balance.toFixed(4)} ETH</span>
          <div style={{ background: accent + "22", border: `1px solid ${accent}44`, borderRadius: 6, padding: "6px 12px", fontSize: 11, color: accent }}>
            {WALLETS[0].addr}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ maxWidth: 600, margin: "0 auto 16px", display: "flex", gap: 2, background: card, borderRadius: 8, padding: 3 }}>
        {[["play", "Play"], ["admin", "Admin"], ["history", "History"]].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} style={{
            flex: 1, padding: "10px 0", background: tab === key ? border : "transparent",
            color: tab === key ? text1 : text2, border: "none", borderRadius: 6, fontSize: 12,
            fontWeight: 600, cursor: "pointer", fontFamily: font, transition: "all 0.2s",
          }}>{label}</button>
        ))}
      </div>

      <div style={{ maxWidth: 600, margin: "0 auto" }}>

        {/* ── PLAY TAB ── */}
        {tab === "play" && (
          <div style={{ animation: "slideUp 0.3s ease" }}>
            {/* Status Card */}
            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 12, padding: 24, marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
                <div>
                  <div style={{ fontSize: 10, color: text2, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Round</div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: accent }}>#{round}</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 10, color: text2, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Prize Pool</div>
                  <div style={{ fontSize: 28, fontWeight: 700 }}>{pool.toFixed(2)} <span style={{ fontSize: 14, color: text2 }}>ETH</span></div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 10, color: text2, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Status</div>
                  <div style={{
                    fontSize: 12, fontWeight: 600, padding: "4px 10px", borderRadius: 20,
                    background: state === "OPEN" ? "#065f46" : warn + "33",
                    color: state === "OPEN" ? accent : warn,
                    display: "inline-block",
                    animation: state === "CALCULATING" ? "pulse 1s infinite" : "none",
                  }}>{state}</div>
                </div>
              </div>

              {/* Progress bar */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: text2, marginBottom: 4 }}>
                  <span>Players</span>
                  <span>{players.length} / 3 minimum</span>
                </div>
                <div style={{ height: 4, background: border, borderRadius: 2 }}>
                  <div style={{
                    height: "100%", borderRadius: 2, transition: "width 0.4s ease",
                    width: `${Math.min(100, (players.length / 3) * 100)}%`,
                    background: players.length >= 3 ? accent : warn,
                  }} />
                </div>
              </div>

              {/* Buttons */}
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={handleEnter} disabled={state !== "OPEN"} style={{
                  flex: 1, padding: "14px 0", background: state === "OPEN" ? accent : border,
                  color: state === "OPEN" ? "#0a0e17" : text2, border: "none", borderRadius: 8,
                  fontSize: 13, fontWeight: 700, cursor: state === "OPEN" ? "pointer" : "not-allowed",
                  fontFamily: font,
                }}>
                  Enter Lottery ({ENTRY_FEE} ETH)
                </button>
                <button onClick={handleBotEnter} disabled={state !== "OPEN"} style={{
                  padding: "14px 16px", background: "#1e293b", color: text2, border: `1px solid ${border}`,
                  borderRadius: 8, fontSize: 12, cursor: state === "OPEN" ? "pointer" : "not-allowed",
                  fontFamily: font,
                }} title="Simulate another player joining">
                  + Bot
                </button>
              </div>
            </div>

            {/* Players List */}
            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 12, padding: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 12, display: "flex", justifyContent: "space-between" }}>
                <span>Current Players</span>
                <span style={{ color: text2, fontWeight: 400 }}>{players.length} entered</span>
              </div>
              {players.length === 0 ? (
                <div style={{ textAlign: "center", padding: "24px 0", color: text2, fontSize: 12 }}>
                  No players yet. Be the first to enter!
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {players.map((p, i) => (
                    <div key={i} style={{
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                      padding: "8px 12px", borderRadius: 6, fontSize: 12,
                      background: spinIdx === i ? accent + "33" : (i % 2 === 0 ? "transparent" : border + "44"),
                      border: spinIdx === i ? `1px solid ${accent}66` : "1px solid transparent",
                      transition: "all 0.1s",
                    }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{
                          width: 24, height: 24, borderRadius: "50%",
                          background: p.addr === WALLETS[0].addr ? accent + "33" : border,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: 10, color: p.addr === WALLETS[0].addr ? accent : text2,
                          fontWeight: 700,
                        }}>
                          {p.name[0]}
                        </div>
                        <span style={{ fontWeight: p.addr === WALLETS[0].addr ? 600 : 400 }}>
                          {p.name} {p.addr === WALLETS[0].addr && <span style={{ color: accent, fontSize: 10 }}>(you)</span>}
                        </span>
                      </div>
                      <span style={{ color: text2 }}>{shortAddr(p.addr)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Last Winner */}
            {lastWinner && (
              <div style={{
                marginTop: 16, background: `linear-gradient(135deg, ${accent}11, ${accent}05)`,
                border: `1px solid ${accent}33`, borderRadius: 12, padding: 20, animation: "slideUp 0.4s ease",
              }}>
                <div style={{ fontSize: 10, color: accent, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>
                  Last Winner — Round #{round - 1}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>{lastWinner.name}</div>
                    <div style={{ fontSize: 11, color: text2 }}>{lastWinner.addr}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 20, fontWeight: 700, color: accent }}>{lastPrize} ETH</div>
                    <div style={{ fontSize: 10, color: text2 }}>prize won</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── ADMIN TAB ── */}
        {tab === "admin" && (
          <div style={{ animation: "slideUp 0.3s ease" }}>
            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 12, padding: 24, marginBottom: 16 }}>
              <div style={{ fontSize: 10, color: warn, textTransform: "uppercase", letterSpacing: 1, marginBottom: 16 }}>
                ⚡ Manager Panel
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
                <div style={{ background: border + "66", borderRadius: 8, padding: 16 }}>
                  <div style={{ fontSize: 10, color: text2, marginBottom: 4 }}>Prize Pool</div>
                  <div style={{ fontSize: 20, fontWeight: 700 }}>{pool.toFixed(4)} <span style={{ fontSize: 11, color: text2 }}>ETH</span></div>
                </div>
                <div style={{ background: border + "66", borderRadius: 8, padding: 16 }}>
                  <div style={{ fontSize: 10, color: text2, marginBottom: 4 }}>Platform Fees</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: warn }}>{accFees.toFixed(4)} <span style={{ fontSize: 11, color: text2 }}>ETH</span></div>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <button onClick={handlePickWinner} disabled={players.length < 3 || state !== "OPEN"} style={{
                  padding: "14px 0", background: players.length >= 3 && state === "OPEN" ? "#7c3aed" : border,
                  color: players.length >= 3 && state === "OPEN" ? "#fff" : text2, border: "none",
                  borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: players.length >= 3 && state === "OPEN" ? "pointer" : "not-allowed",
                  fontFamily: font,
                }}>
                  {spinning ? "Drawing Winner..." : `Pick Winner (${players.length}/3 players)`}
                </button>
                <button onClick={handleWithdraw} disabled={accFees <= 0} style={{
                  padding: "14px 0", background: accFees > 0 ? warn + "22" : border,
                  color: accFees > 0 ? warn : text2, border: `1px solid ${accFees > 0 ? warn + "44" : border}`,
                  borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: accFees > 0 ? "pointer" : "not-allowed",
                  fontFamily: font,
                }}>
                  Withdraw Fees ({accFees.toFixed(4)} ETH)
                </button>
              </div>
            </div>

            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 12, padding: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 12 }}>Contract Info</div>
              {[
                ["Entry Fee", `${ENTRY_FEE} ETH`],
                ["Platform Fee", `${PLATFORM_FEE_PCT}%`],
                ["Current Round", `#${round}`],
                ["State", state],
                ["Total Rounds Played", `${round - 1}`],
              ].map(([k, v], i) => (
                <div key={i} style={{
                  display: "flex", justifyContent: "space-between", padding: "8px 0",
                  borderBottom: i < 4 ? `1px solid ${border}44` : "none", fontSize: 12,
                }}>
                  <span style={{ color: text2 }}>{k}</span>
                  <span style={{ fontWeight: 500 }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── HISTORY TAB ── */}
        {tab === "history" && (
          <div style={{ animation: "slideUp 0.3s ease" }}>
            <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 12, padding: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 16 }}>Round History</div>
              {history.length === 0 ? (
                <div style={{ textAlign: "center", padding: "32px 0", color: text2, fontSize: 12 }}>
                  No rounds completed yet. Enter the lottery and draw a winner!
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {[...history].reverse().map((h, i) => (
                    <div key={i} style={{
                      background: border + "44", borderRadius: 8, padding: 16,
                      border: `1px solid ${border}`,
                    }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                        <span style={{ fontSize: 11, color: accent, fontWeight: 600 }}>Round #{h.round}</span>
                        <span style={{ fontSize: 11, color: text2 }}>{h.players} players</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 600 }}>🏆 {h.winner}</div>
                          <div style={{ fontSize: 10, color: text2, marginTop: 2 }}>{h.addr}</div>
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: accent }}>{h.prize} ETH</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div style={{ textAlign: "center", padding: "24px 0 8px", fontSize: 10, color: text2 + "88" }}>
          Lottery DApp • Solidity ^0.8.24 • Hardhat • block.prevrandao randomness
        </div>
      </div>
    </div>
  );
}
