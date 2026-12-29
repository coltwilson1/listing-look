// Browser only. Sends a file straight to storage with a one-time link, and
// returns "" or what went wrong, to follow the file's name.
// XMLHttpRequest because fetch can't report upload progress.
export function sendFile(url, file, type, onProgress) {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", type);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      if (xhr.status < 300) return resolve("");
      const tooBig = xhr.status === 413 || /maximum allowed size/i.test(xhr.responseText);
      resolve(tooBig ? TOO_LARGE : "didn't upload");
    };
    xhr.onerror = () => resolve("didn't upload. Check your connection");
    xhr.send(file);
  });
}
export const TOO_LARGE = "is too large";
