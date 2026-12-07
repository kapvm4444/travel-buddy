"use client";
// Opened by the "Copy code" button in login emails: an email cannot copy by itself.
// The code arrives after "#", which browsers never send to any server.
import { useEffect, useState } from "react";
import { LuCheck, LuCopy } from "react-icons/lu";

/** Clipboard API needs https; the old way also works on the home network. */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = document.createElement("textarea");
    box.value = text;
    document.body.appendChild(box);
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    return ok;
  }
}

export default function CopyCode() {
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const found = location.hash.slice(1);
    if (!/^\d{4,10}$/.test(found)) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the hash exists only in the browser
    setCode(found);
    // some browsers allow copying on open; if not, the button below does it
    copyText(found).then(setCopied);
  }, []);

  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center gap-5 px-4 py-8 text-center">
      {code ? (
        <>
          <p className="text-lg font-semibold">
            Your code
            <span className="block">તમારો કોડ</span>
          </p>
          <p className="select-all rounded-xl border-4 border-ink bg-card py-5 font-mono text-5xl font-black tracking-[0.2em] shadow-[6px_6px_0_var(--ink)]">
            {code}
          </p>
          <button
            onClick={async () => setCopied(await copyText(code))}
            className="press flex min-h-16 items-center justify-center gap-3 rounded-xl border-4 border-ink bg-pri text-xl font-extrabold text-onpri shadow-[6px_6px_0_var(--ink)]"
          >
            {copied ? <LuCheck /> : <LuCopy />}
            {copied ? "Copied · કોપી થયો" : "Copy code · કોડ કોપી કરો"}
          </button>
          <p role="status" className="text-mut">
            {copied ? "Now go back to the app and paste it. હવે એપમાં પાછા જાઓ અને પેસ્ટ કરો." : ""}
          </p>
        </>
      ) : (
        <p>
          Open this page from the button in your email.
          <span className="block">ઈમેલમાંના બટનથી આ પેજ ખોલો.</span>
        </p>
      )}
    </main>
  );
}
