"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_MEDIA_MB, MEDIA_ACCEPT, mediaType } from "@/app/lib/mediaRules";

const light = "font-sans text-[0.8rem] font-semibold bg-white text-ink border border-border px-3.5 py-2 rounded-xl cursor-pointer no-underline hover:border-ink transition-colors disabled:opacity-50";

function fmtSize(bytes) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// XMLHttpRequest because fetch can't report upload progress.
function send(url, file, type, onProgress) {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", type);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      if (xhr.status < 300) return resolve("");
      const tooBig = xhr.status === 413 || /maximum allowed size/i.test(xhr.responseText);
      resolve(tooBig ? "is too large" : "didn't upload");
    };
    xhr.onerror = () => resolve("didn't upload. Check your connection");
    xhr.send(file);
  });
}

function Preview({ file }) {
  const [failed, setFailed] = useState(false);
  const box = "w-full aspect-square bg-light-gray";
  if (failed) {
    return <div className={`${box} flex items-center justify-center text-center px-4 font-sans text-[0.78rem] text-slate`}>No preview in this browser. You can still download it.</div>;
  }
  // "#t=0.1" makes phones show a first frame.
  return file.type?.startsWith("video/") ? (
    <video src={`${file.url}#t=0.1`} controls playsInline preload="metadata" onError={() => setFailed(true)} className={`${box} object-contain`} />
  ) : (
    // Plain img: next/image can't load private images
    // eslint-disable-next-line @next/next/no-img-element
    <img src={file.url} alt={file.name} loading="lazy" onError={() => setFailed(true)} className={`${box} object-cover`} />
  );
}

// Photos and videos shared between a client and the admin.
// call(method, { query, body }) talks to the right API for whoever is signed in.
export default function MediaLibrary({ call, showToast, onUploaded }) {
  const [files, setFiles] = useState(null);
  const [errors, setErrors] = useState([]);
  const [progress, setProgress] = useState("");
  const [removing, setRemoving] = useState(null);
  const callRef = useRef(call);

  useEffect(() => {
    callRef.current("GET").then((d) => {
      setFiles(d.files || []);
      if (d.error) setErrors([d.error]);
    });
  }, []);

  // Closing the page would cancel the upload, so ask first.
  useEffect(() => {
    if (!progress) return;
    const warn = (e) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [progress]);

  async function reload() {
    const d = await call("GET");
    if (d.files) setFiles(d.files);
  }

  async function upload(e) {
    const chosen = [...e.target.files];
    e.target.value = "";
    if (!chosen.length) return;
    const problems = [];
    let done = 0;
    setErrors([]);
    for (const [i, file] of chosen.entries()) {
      const label = chosen.length > 1 ? `Uploading ${i + 1} of ${chosen.length}` : "Uploading";
      setProgress(`${label}…`);
      if (!mediaType(file.name)) { problems.push(`${file.name}: this file type isn't supported.`); continue; }
      if (file.size > MAX_MEDIA_MB * 1024 * 1024) { problems.push(`${file.name} is ${fmtSize(file.size)}. The limit is ${MAX_MEDIA_MB} MB, so trim it into shorter clips.`); continue; }
      const start = await call("POST", { body: { name: file.name, size: file.size } });
      if (start.error) { problems.push(`${file.name}: ${start.error}`); continue; }
      const problem = await send(start.uploadUrl, file, start.type, (pct) => setProgress(`${label}, ${pct}%`));
      if (problem) problems.push(`${file.name} ${problem}.`);
      else done++;
    }
    setProgress("");
    setErrors(problems);
    if (done) {
      showToast(`${done} ${done === 1 ? "file" : "files"} uploaded`);
      onUploaded?.(done);
      reload();
    }
  }

  async function remove(id) {
    const result = await call("DELETE", { query: `?file=${encodeURIComponent(id)}` });
    setRemoving(null);
    if (result.error) return showToast(result.error, "error");
    showToast("File deleted");
    reload();
  }

  return (
    <div>
      <label className={`inline-block font-sans text-[0.88rem] font-semibold text-white px-5 py-3 rounded-xl transition-colors ${progress ? "bg-slate" : "bg-ink hover:bg-brass cursor-pointer"}`}>
        {progress || "+ Upload Videos or Photos"}
        <input type="file" multiple accept={MEDIA_ACCEPT} disabled={Boolean(progress)} onChange={upload} className="sr-only" />
      </label>
      <p className="font-sans text-[0.8rem] text-slate mt-2.5 mb-6">
        {progress ? "Keep this page open until it finishes." : `Up to ${MAX_MEDIA_MB} MB per file. For longer videos, upload a few clips of 30 seconds or less.`}
      </p>

      {errors.length > 0 && (
        <ul role="alert" className="font-sans text-[0.83rem] text-rose-600 mb-5 p-0 m-0 list-none space-y-1 break-words">
          {errors.map((m, i) => <li key={i}>{m}</li>)}
        </ul>
      )}
      {!files && <p className="font-sans text-[0.85rem] text-slate">Loading…</p>}
      {files?.length === 0 && !errors.length && (
        <div className="bg-white rounded-2xl border border-border p-8 text-center font-sans text-[0.88rem] text-slate">No files yet.</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {files?.map((f) => (
          <article key={f.id} className="bg-white rounded-2xl border border-border overflow-hidden">
            <Preview file={f} />
            <div className="p-4">
              <p title={f.name} className="font-sans text-[0.86rem] font-semibold text-ink truncate">{f.name}</p>
              <p className="font-sans text-[0.76rem] text-slate mt-0.5 mb-3">
                {fmtSize(f.size)}, added {new Date(f.uploadedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </p>
              {removing === f.id ? (
                <div className="flex gap-2">
                  <button onClick={() => remove(f.id)} className="font-sans text-[0.8rem] font-semibold bg-rose-600 text-white border-none px-3.5 py-2 rounded-xl cursor-pointer hover:bg-rose-700">Delete for good</button>
                  <button onClick={() => setRemoving(null)} className={light}>Keep</button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <a href={f.downloadUrl} className={light}>Download</a>
                  <button onClick={() => setRemoving(f.id)} className={`${light} text-rose-600`}>Delete</button>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
