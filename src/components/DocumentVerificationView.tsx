import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, FileText, Loader2, ShieldCheck, Upload } from 'lucide-react';
import { postApiJson } from '../services/apiClient';

interface ForensicVerdict {
  verdictStatus: 'Authentic / Likely Original' | 'Suspicious — Needs Official Check' | 'High Risk / Likely Fake';
  authenticityScore: number;
  documentTypeAndCountry: string;
  forensicChecksPassed: string[];
  redFlags: string[];
  officialVerificationPortalName: string;
  officialVerificationUrl: string;
}

export function DocumentVerificationView({ selectedCountry }: { selectedCountry: string }) {
  const [textInput, setTextInput] = useState<string>('');
  const [imagePayload, setImagePayload] = useState<{ mimeType: string; data: string } | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<ForensicVerdict | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64String = reader.result as string;
      const commaIdx = base64String.indexOf(',');
      const pureData = commaIdx !== -1 ? base64String.slice(commaIdx + 1) : base64String;
      setImagePayload({
        mimeType: file.type || 'image/png',
        data: pureData,
      });
      setImagePreview(base64String);
    };
    reader.readAsDataURL(file);
  };

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim() && !imagePayload) {
      setError('Please upload a document image or paste text to verify.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await postApiJson<{ verdict: ForensicVerdict }>(
        '/api/verify-document',
        {
          textInput,
          image: imagePayload,
          country: selectedCountry,
        },
        'Document verification failed.'
      );
      setVerdict(res.verdict);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Document verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 ss-fade-up">
      {/* Header Banner */}
      <div className="rounded-[28px] border border-white/80 bg-white/80 p-6 sm:p-8 shadow-sm backdrop-blur-md space-y-3 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--ink)] text-[var(--paper)] shadow-sm">
          <ShieldCheck className="h-6 w-6" strokeWidth={2} />
        </div>
        <h1 className="text-[28px] sm:text-[34px] font-extrabold text-[var(--ink)]">
          AI Document Verification & Forensic Shield
        </h1>
        <p className="text-[15px] font-medium text-[var(--muted)] max-w-xl mx-auto">
          Scan offer letters, visas, degrees, or bank statements for forgery, tampering signs, and mismatched credentials.
        </p>
      </div>

      {!verdict ? (
        <form onSubmit={handleScan} className="rounded-[28px] border border-white/80 bg-white/90 p-6 sm:p-8 shadow-sm backdrop-blur-md space-y-6">
          <div className="space-y-2">
            <label className="text-[14px] font-bold text-[var(--ink)]">Upload Document Image or PDF Screenshot</label>
            <div className="flex flex-col items-center justify-center rounded-[20px] border-2 border-dashed border-[var(--line)] bg-[var(--surface)] p-8 text-center transition-colors hover:border-[var(--ink)]">
              {imagePreview ? (
                <div className="space-y-3">
                  <img src={imagePreview} alt="Preview" className="max-h-48 rounded-xl object-contain mx-auto shadow-xs" />
                  <button
                    type="button"
                    onClick={() => {
                      setImagePayload(null);
                      setImagePreview(null);
                    }}
                    className="text-[13px] font-bold text-red-600 hover:underline"
                  >
                    Remove image
                  </button>
                </div>
              ) : (
                <label className="cursor-pointer space-y-2">
                  <Upload className="mx-auto h-10 w-10 text-[var(--muted)]" strokeWidth={1.75} />
                  <p className="text-[15px] font-bold text-[var(--ink)]">Click to upload document image</p>
                  <p className="text-[12px] text-[var(--muted)]">PNG, JPG, WEBP up to 15MB</p>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[14px] font-bold text-[var(--ink)]">Or Paste Document Text / Offer Details</label>
            <textarea
              rows={4}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Paste visa terms, salary figures, university offer text, or serial numbers here..."
              className="w-full rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-4 text-[15px] font-medium text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-2xl border border-[var(--moderate)]/50 bg-[#FFF7DB] p-4 text-[#664400] text-center font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="ss-btn-primary w-full py-4 text-[16px] font-bold inline-flex items-center justify-center gap-2.5"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2} />
                <span>Running Deep Forensic Scan...</span>
              </>
            ) : (
              <span>Verify Document Authenticity</span>
            )}
          </button>
        </form>
      ) : (
        <div className="rounded-[28px] border border-white/90 bg-white p-7 sm:p-9 shadow-md space-y-6 animate-in fade-in duration-300">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-5">
            <div>
              <span className="text-[13px] font-bold text-[var(--muted)] uppercase tracking-wider">Forensic Examination Result</span>
              <h2 className="text-[24px] font-extrabold text-[var(--ink)]">{verdict.documentTypeAndCountry}</h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-[var(--surface)] px-4 py-1.5 text-[15px] font-extrabold border border-[var(--line)]">
                Score: {verdict.authenticityScore}%
              </span>
              <span
                className={`rounded-full px-4 py-1.5 text-[14px] font-bold ${
                  verdict.verdictStatus.includes('Authentic')
                    ? 'bg-[#E6F5EE] text-[#145338]'
                    : verdict.verdictStatus.includes('Suspicious')
                      ? 'bg-[#FFF7DB] text-[#664400]'
                      : 'bg-red-50 text-red-700'
                }`}
              >
                {verdict.verdictStatus}
              </span>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-[20px] bg-[#E6F5EE]/55 p-5 border border-[#2F9E6E]/30 space-y-3">
              <h3 className="text-[16px] font-extrabold text-[#145338] flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-[#2F9E6E]" strokeWidth={2} />
                <span>Forensic Checks Passed</span>
              </h3>
              <ul className="space-y-2">
                {Array.isArray(verdict.forensicChecksPassed) && verdict.forensicChecksPassed.map((chk, i) => (
                  <li key={i} className="flex items-start gap-2 text-[14px] font-medium text-[var(--ink)]">
                    <span className="text-[#2F9E6E] font-bold mt-0.5">✓</span>
                    <span>{chk}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[20px] bg-red-50/55 p-5 border border-red-200 space-y-3">
              <h3 className="text-[16px] font-extrabold text-red-800 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-600" strokeWidth={2} />
                <span>Tampering Signs & Red Flags</span>
              </h3>
              <ul className="space-y-2">
                {Array.isArray(verdict.redFlags) && verdict.redFlags.map((flag, i) => (
                  <li key={i} className="flex items-start gap-2 text-[14px] font-medium text-[var(--ink)]">
                    <span className="text-red-600 font-bold mt-0.5">⚠</span>
                    <span>{flag}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-6 space-y-4">
            <h3 className="text-[16px] font-extrabold text-[var(--ink)]">How to Verify Officially</h3>
            <p className="text-[15px] font-medium text-[var(--muted)]">
              To guarantee absolute validity, inspect this document directly on the official {selectedCountry} portal: <strong>{verdict.officialVerificationPortalName}</strong>.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={verdict.officialVerificationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ss-btn-primary py-3 px-6 text-[15px] font-bold inline-flex items-center gap-2"
              >
                <span>Verify on Official Portal</span>
                <ExternalLink className="h-4 w-4" strokeWidth={2} />
              </a>
              <button
                type="button"
                onClick={() => setVerdict(null)}
                className="ss-btn-secondary py-3 px-6 text-[15px] font-bold"
              >
                Scan Another Document
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
