import { Wrap } from "@/components/wrap";
import { CopyButton } from "@/components/copy-button";
import { Markdown, InlineMarkdown } from "@/components/markdown";
import { H1, H2, P, Note } from "@/components/prose";
import { fetchReleases, type Asset, type Release } from "@/lib/releases";

export const metadata = { title: "Downloads" };
export const revalidate = 300;

const PLATFORM_LABEL: Record<string, string> = {
  "macos-arm64": "macOS, arm64",
  "macos-x64": "macOS, x64",
  "linux-x64": "Linux, x64",
  "linux-arm64": "Linux, arm64",
  "windows-x64": "Windows, x64",
};

function DownloadRow({ label, asset }: { label: string; asset: Asset }) {
  const sizeMb = (asset.size / 1024 / 1024).toFixed(1);
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[6px] border border-[color:var(--rule)] bg-[color:var(--panel)] px-[14px] py-[11px] font-mono text-[13px]">
      <span className="w-[120px] shrink-0 text-[11px] uppercase tracking-[0.06em] text-[color:var(--text-faint)]">{label}</span>
      <span className="flex-1 overflow-x-auto whitespace-nowrap text-[color:var(--text)]">
        {asset.name} <span className="text-[color:var(--text-faint)]">({sizeMb} MB)</span>
      </span>
      {asset.sha256Url && (
        <a
          href={asset.sha256Url}
          className="no-rule font-mono text-[11px] uppercase tracking-[0.06em] text-[color:var(--text-faint)] hover:text-[color:var(--link)] transition-colors"
        >
          sha256
        </a>
      )}
      <CopyButton text={asset.url} />
      <a
        href={asset.url}
        download
        className="no-rule inline-flex items-center font-mono text-[11px] uppercase tracking-[0.06em] font-medium text-[color:var(--bg)] bg-[color:var(--link)] hover:bg-[color:var(--link-hover)] transition-colors px-3 py-1 rounded-[4px]"
      >
        download
      </a>
    </div>
  );
}

/* A release body opens with a one-line summary; the rest is the
   Added / Changed / Fixed lists. */
function splitNotes(body: string): { summary: string; rest: string } {
  const text = body.replace(/\r\n?/g, "\n").trim();
  const cut = text.indexOf("\n\n");
  const first = cut < 0 ? text : text.slice(0, cut);
  if (/^[#\-*|]/.test(first) || first.includes("\n")) return { summary: "", rest: text };
  return { summary: first, rest: cut < 0 ? "" : text.slice(cut + 2) };
}

function releaseDate(r: Release): string {
  return new Date(r.published).toISOString().slice(0, 10);
}

function ReleaseNotes({ release, open }: { release: Release; open: boolean }) {
  const { summary, rest } = splitNotes(release.body);
  const head = (
    <>
      <span className="text-[16px] font-semibold tracking-tight text-[color:var(--text)]">{release.tag}</span>
      <span className="font-mono text-[11.5px] text-[color:var(--text-faint)]">{releaseDate(release)}</span>
    </>
  );
  const notes = rest ? (
    <div className="mt-2 w-full max-w-full break-words" style={{ overflowWrap: "anywhere" }}>
      <Markdown source={rest} compact />
    </div>
  ) : null;
  if (open) {
    return (
      <article className="border-t border-[color:var(--rule-soft)] pt-5 mt-6">
        <div className="flex items-baseline gap-3">{head}</div>
        {summary && <p className="mt-1.5 text-[15px] leading-[1.6] text-[color:var(--text-muted)]"><InlineMarkdown text={summary} /></p>}
        {notes}
      </article>
    );
  }
  return (
    <details className="group border-t border-[color:var(--rule-soft)] py-3">
      <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-3 gap-y-1">
        {head}
        {summary && <span className="text-[14px] text-[color:var(--text-muted)]"><InlineMarkdown text={summary} /></span>}
        <span className="ml-auto font-mono text-[11px] text-[color:var(--link)] group-open:hidden">show</span>
        <span className="ml-auto hidden font-mono text-[11px] text-[color:var(--link)] group-open:inline">hide</span>
      </summary>
      {notes}
    </details>
  );
}

export default async function DownloadsPage() {
  const releases = await fetchReleases();
  const latest = releases[0];

  return (
    <Wrap>
      <section className="pt-14 pb-12">
        <H1>Downloads</H1>
        {latest ? (
          <>
            <P>
              Latest: <code>{latest.tag}</code>, published {new Date(latest.published).toISOString().slice(0, 10)}.
            </P>
            <Note>
              These are raw binaries. The install one-liner at{" "}
              <a href="/install"><code>xslang.org/install</code></a> picks the
              right asset for the host, drops it on <code>PATH</code>, and
              sets up the cache and lib directories. Pull a binary from below
              for a hand-wired install.
            </Note>
            <div className="flex flex-col gap-1.5 my-7">
              {Object.keys(PLATFORM_LABEL).map(p => {
                const a = latest.assets.find(x => x.platform === p);
                if (!a) return null;
                return <DownloadRow key={p} label={PLATFORM_LABEL[p]} asset={a} />;
              })}
            </div>
          </>
        ) : (
          <P>Could not reach the GitHub releases API just now. Refresh in a minute.</P>
        )}

        <H2 id="verify">Verify</H2>
        <P>
          Each binary has a SHA-256 sum file next to it. Download both and run <code>shasum -a 256 -c xs-{"<platform>"}.sha256</code> (or <code>sha256sum -c</code>).
        </P>

        <H2 id="changelog">Changelog</H2>
        {(() => {
          const noted = releases.filter(r => r.body && r.body.trim());
          const bare = releases.filter(r => !r.body || !r.body.trim());
          return (
            <>
              {noted.map((r, i) => <ReleaseNotes key={r.tag} release={r} open={i < 3} />)}
              {bare.length > 0 && (
                <p className="border-t border-[color:var(--rule-soft)] pt-4 mt-2 text-[14px] text-[color:var(--text-muted)]">
                  {bare[bare.length - 1].tag} to {bare[0].tag} came out before release notes were kept.
                </p>
              )}
            </>
          );
        })()}
      </section>
    </Wrap>
  );
}
