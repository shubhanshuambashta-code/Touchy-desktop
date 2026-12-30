const sourceArchive = 'https://github.com/shubhanshuambashta-code/Touchy-desktop/archive/refs/heads/main.zip';

export function SourceDownload() {
  return (
    <div className="source-download" aria-label="Download Touchy source">
      <h3>Download the Touchy source.</h3>
      <p>Get the Windows and Linux source code from GitHub. Extract the ZIP before running setup.</p>
      <a className="button-primary" href={sourceArchive}>
        Download Touchy source ZIP <span aria-hidden="true">↓</span>
      </a>
      <p className="small-note">Desktop setup requires Bun, Rust, Python, platform build tools, and your AI configuration.</p>
    </div>
  );
}
