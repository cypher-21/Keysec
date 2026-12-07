"use client";

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { SidebarToggle } from '@/components/sidebar-toggle';
import { Textarea } from '@/components/ui/textarea';
import { Copy, CheckCircle, AlertCircle, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { copyToClipboard, cn } from '@/lib/utils';
import { useFavorites } from '@/hooks/use-favorites';
import {
  decodeJwtDetailed,
  decodeSecretBytes,
  encodeBase64Url,
  isJsonObject,
  signJwtHmac,
  utf8Encode,
  verifyInteractiveJwt,
  type HmacJwtAlgorithm,
  type JwtVerificationResult,
  type SecretEncodingFormat,
} from './utils';

interface JWTInteractiveProps {
  toolId: string;
  toolName: string;
  toolDescription: string;
}

const HMAC_ALGORITHMS = new Set<string>(['HS256', 'HS384', 'HS512']);

export function JWTInteractive({ toolId, toolName, toolDescription }: JWTInteractiveProps) {
  const [jwtToken, setJwtToken] = useState('');
  const [header, setHeader] = useState('');
  const [payload, setPayload] = useState('');
  const [signature, setSignature] = useState('');
  const [secret, setSecret] = useState('');
  const [encodingFormat, setEncodingFormat] = useState<SecretEncodingFormat>('UTF-8');
  const [error, setError] = useState('');
  const [copySuccess, setCopySuccess] = useState<'jwt' | 'json' | null>(null);
  const [lastEditedSide, setLastEditedSide] = useState<'jwt' | 'json' | null>(null);

  const [headerValid, setHeaderValid] = useState(false);
  const [headerError, setHeaderError] = useState('');
  const [payloadValid, setPayloadValid] = useState(false);
  const [payloadError, setPayloadError] = useState('');
  const [verification, setVerification] = useState<JwtVerificationResult>({
    status: 'idle',
    message: 'Paste a JWT to decode and verify, or edit Header & Payload to sign',
  });

  const { toast } = useToast();
  const { isFavorite, toggleFavorite } = useFavorites();
  const isToolFavorite = isFavorite(toolId);

  const validateJsonObject = useCallback((jsonString: string): { valid: boolean; error: string; parsed?: Record<string, unknown> } => {
    if (!jsonString || jsonString.trim() === '') {
      return { valid: false, error: '' };
    }
    try {
      const parsed: unknown = JSON.parse(jsonString);
      if (!isJsonObject(parsed)) {
        return { valid: false, error: 'Must be a JSON object' };
      }
      return { valid: true, error: '', parsed };
    } catch (err) {
      return { valid: false, error: (err as Error).message };
    }
  }, []);

  // Decode & verify when user edits the JWT token (or updates key/encoding while in JWT mode)
  useEffect(() => {
    if (lastEditedSide !== 'jwt') return;
    let cancelled = false;

    const run = async () => {
      if (!jwtToken || jwtToken.trim() === '') {
        setHeader('');
        setPayload('');
        setSignature('');
        setError('');
        setHeaderValid(false);
        setHeaderError('');
        setPayloadValid(false);
        setPayloadError('');
        setVerification({
          status: 'idle',
          message: 'Paste a JWT to decode and verify, or edit Header & Payload to sign',
        });
        return;
      }

      try {
        const decoded = decodeJwtDetailed(jwtToken);
        if (cancelled) return;
        setHeader(JSON.stringify(decoded.header, null, 2));
        setPayload(JSON.stringify(decoded.payload, null, 2));
        setSignature(decoded.signature);
        setError('');
        setHeaderValid(true);
        setHeaderError('');
        setPayloadValid(true);
        setPayloadError('');
      } catch (err) {
        if (cancelled) return;
        setError((err as Error).message);
        setHeader('');
        setPayload('');
        setSignature('');
        setHeaderValid(false);
        setPayloadValid(false);
        setVerification({
          status: 'invalid',
          message: `Cannot verify malformed JWT: ${(err as Error).message}`,
        });
        return;
      }

      try {
        setVerification({ status: 'unverified', message: 'Signature not verified' });
        const result = await verifyInteractiveJwt(jwtToken, secret, encodingFormat);
        if (cancelled) return;
        setVerification(result);
      } catch (err) {
        if (cancelled) return;
        setVerification({
          status: 'invalid',
          message: (err as Error).message,
        });
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [jwtToken, secret, encodingFormat, lastEditedSide]);

  // Encode & sign when user edits Header / Payload (or updates secret/encoding in JSON mode)
  useEffect(() => {
    if (lastEditedSide !== 'json') return;
    let cancelled = false;

    const run = async () => {
      setJwtToken('');
      setSignature('');
      setError('');
      setVerification({ status: 'unverified', message: 'No signed result for the current inputs' });
      const headerValidation = header.trim() === ''
        ? { valid: true, error: '', parsed: { alg: 'HS256', typ: 'JWT' } as Record<string, unknown> }
        : validateJsonObject(header);
      const payloadValidation = validateJsonObject(payload);

      setHeaderValid(headerValidation.valid && (!headerValidation.parsed?.alg || HMAC_ALGORITHMS.has(String(headerValidation.parsed.alg))));
      if (!headerValidation.valid) {
        setHeaderError(headerValidation.error);
      } else if (headerValidation.parsed?.alg && !HMAC_ALGORITHMS.has(String(headerValidation.parsed.alg))) {
        setHeaderError(`Signing supports HS256, HS384, or HS512 (got "${String(headerValidation.parsed.alg)}")`);
      } else {
        setHeaderError('');
      }

      setPayloadValid(payloadValidation.valid);
      setPayloadError(payloadValidation.error);

      if (!payload || payload.trim() === '') {
        setJwtToken('');
        setSignature('');
        setError('');
        setVerification({
          status: 'idle',
          message: 'Enter a JSON payload to build a JWT',
        });
        return;
      }

      if (!headerValidation.valid || !payloadValidation.valid || !headerValidation.parsed || !payloadValidation.parsed) {
        setJwtToken('');
        setSignature('');
        return;
      }

      const algValue = headerValidation.parsed.alg ?? 'HS256';
      if (typeof algValue !== 'string' || !HMAC_ALGORITHMS.has(algValue)) {
        setJwtToken('');
        setSignature('');
        setVerification({
          status: 'unsupported',
          message: `Cannot sign with "${String(algValue)}" here — use HS256, HS384, or HS512`,
        });
        return;
      }
      const alg = algValue as HmacJwtAlgorithm;
      const effectiveHeader = header.trim() === ''
        ? headerValidation.parsed
        : { ...headerValidation.parsed, alg };

      if (!secret) {
        const headerB64 = encodeBase64Url(utf8Encode(JSON.stringify(effectiveHeader)));
        const payloadB64 = encodeBase64Url(utf8Encode(JSON.stringify(payloadValidation.parsed)));
        setJwtToken(`${headerB64}.${payloadB64}.[signature-requires-secret]`);
        setSignature('');
        setError('');
        setVerification({
          status: 'unverified',
          message: `Unsigned draft (${alg}) — enter a secret to sign`,
        });
        return;
      }

      let secretBytes: Uint8Array;
      try {
        secretBytes = decodeSecretBytes(secret, encodingFormat);
      } catch (err) {
        setJwtToken('');
        setSignature('');
        setVerification({
          status: 'invalid',
          message: `Invalid secret (${encodingFormat}): ${(err as Error).message}`,
        });
        return;
      }

      try {
        const token = await signJwtHmac(effectiveHeader, payloadValidation.parsed, secretBytes, alg);
        if (cancelled) return;
        const parts = token.split('.');
        setJwtToken(token);
        setSignature(parts[2] ?? '');
        setError('');
        setVerification({
          status: 'verified',
          message: `Signed with ${alg} (${encodingFormat} secret)`,
        });
      } catch (err) {
        if (cancelled) return;
        setError((err as Error).message);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [header, payload, secret, encodingFormat, lastEditedSide, validateJsonObject]);

  const handleJWTChange = (value: string) => {
    setJwtToken(value);
    setLastEditedSide('jwt');
  };

  const handleHeaderChange = (value: string) => {
    setHeader(value);
    setLastEditedSide('json');
  };

  const handlePayloadChange = (value: string) => {
    setPayload(value);
    setLastEditedSide('json');
  };

  const isUnsignedPreview = !jwtToken || jwtToken.includes('[signature-requires-secret]');

  const handleCopyJWT = async () => {
    if (isUnsignedPreview) {
      toast({
        variant: "warning",
        title: "Cannot copy",
        description: jwtToken.includes('[signature-requires-secret]')
          ? "Please provide a secret to generate a signed JWT"
          : "No JWT token available",
      });
      return;
    }
    try {
      await copyToClipboard(jwtToken);
      setCopySuccess('jwt');
      setTimeout(() => setCopySuccess(null), 2000);
      toast({ variant: "success", title: "Copied to clipboard", description: "JWT token copied" });
    } catch {
      toast({ variant: "destructive", title: "Copy failed" });
    }
  };

  const handleCopyJSON = async () => {
    if (!payload) {
      toast({ variant: "warning", title: "Nothing to copy" });
      return;
    }
    try {
      await copyToClipboard(payload);
      setCopySuccess('json');
      setTimeout(() => setCopySuccess(null), 2000);
      toast({ variant: "success", title: "Copied to clipboard" });
    } catch {
      toast({ variant: "destructive", title: "Copy failed" });
    }
  };

  const handleToggleFavorite = () => {
    toggleFavorite(toolId);
    toast({ variant: !isToolFavorite ? "success" : "info", title: !isToolFavorite ? "Added to favorites" : "Removed from favorites" });
  };

  const handleClear = () => {
    setJwtToken('');
    setHeader('');
    setPayload('');
    setSignature('');
    setSecret('');
    setEncodingFormat('UTF-8');
    setError('');
    setLastEditedSide(null);
    setHeaderValid(false);
    setHeaderError('');
    setPayloadValid(false);
    setPayloadError('');
    setVerification({
      status: 'idle',
      message: 'Paste a JWT to decode and verify, or edit Header & Payload to sign',
    });
    toast({ variant: "info", title: "Cleared" });
  };

  const statusToneClass =
    verification.status === 'verified'
      ? 'text-emerald-600 dark:text-emerald-400'
      : verification.status === 'invalid' || verification.status === 'unsecured'
        ? 'text-destructive'
        : verification.status === 'unverified' || verification.status === 'unsupported'
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-muted-foreground';

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Mobile Header */}
      <div className="lg:hidden bg-card border-b px-4 py-3 flex items-center gap-3">
        <SidebarToggle />
        <h2 className="text-lg font-semibold truncate">{toolName}</h2>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleClear} className="h-8 px-2 text-xs">Clear All</Button>
          <Button variant="ghost" size="sm" onClick={handleToggleFavorite} aria-label={isToolFavorite ? "Remove from favorites" : "Add to favorites"} className={cn("h-8 w-8 p-0", isToolFavorite && "text-warning")}>
            <Star className={cn("h-4 w-4", isToolFavorite && "fill-current")} />
          </Button>
        </div>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:block p-6 border-b">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <SidebarToggle />
            <h2 className="text-2xl font-bold">{toolName}</h2>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleToggleFavorite} className={cn("transition-all", isToolFavorite && "bg-warning/10 border-warning/20")}>
              <Star className={cn("h-4 w-4 mr-1", isToolFavorite ? "text-warning fill-current" : "text-muted-foreground")} />
              <span className="hidden sm:inline">{isToolFavorite ? "Favorited" : "Favorite"}</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handleClear}>Clear All</Button>
          </div>
        </div>
        <p className="text-muted-foreground">{toolDescription}</p>
      </div>

      {/* Main Content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4 p-4 overflow-y-auto lg:overflow-hidden">
        {/* Left: JWT Token */}
        <div className="flex flex-col gap-4 min-h-[220px] lg:min-h-0">
          <div className="border rounded-lg overflow-hidden bg-card flex flex-col h-full">
            <div className="bg-muted/50 px-4 py-2 flex items-center justify-between border-b flex-shrink-0">
              <h3 className="text-sm font-mono font-semibold uppercase">ENCODED JWT TOKEN</h3>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={handleCopyJWT} aria-label="Copy JWT token" className="h-7 px-2" disabled={isUnsignedPreview}>
                  <AnimatePresence mode="wait">
                    {copySuccess === 'jwt' ? (
                      <motion.div key="success" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center gap-1">
                        <CheckCircle className="h-3 w-3 text-green-500" /><span>Copied!</span>
                      </motion.div>
                    ) : (
                      <motion.div key="copy" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center gap-1">
                        <Copy className="h-3 w-3" /><span>COPY</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleJWTChange('')} className="h-7 px-2">CLEAR</Button>
              </div>
            </div>
            <div className="p-4 flex-1 overflow-hidden">
              <Textarea
                aria-label="Encoded JWT Token"
                placeholder="Paste JWT token here (e.g., eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...)"
                value={jwtToken}
                onChange={(e) => handleJWTChange(e.target.value)}
                spellCheck={false}
                className="w-full h-full min-h-[150px] resize-none bg-muted/40 font-mono text-sm overflow-y-auto"
              />
            </div>
          </div>
        </div>

        {/* Right: Header, Payload, Secret / Verify */}
        <div className="flex flex-col gap-4 min-h-0 lg:overflow-y-auto">
          {/* Header */}
          <div className="border rounded-lg overflow-hidden bg-card flex-shrink-0">
            <div className="bg-muted/50 px-4 py-2 flex items-center justify-between border-b">
              <h3 className="text-sm font-mono font-semibold uppercase">HEADER: ALGORITHM & TOKEN TYPE</h3>
              <Button variant="ghost" size="sm" onClick={() => handleHeaderChange('')} className="h-7 px-2">CLEAR</Button>
            </div>
            <div className="p-4 space-y-2">
              <div className={cn("text-xs font-medium px-2 py-1 rounded bg-muted/50", headerValid ? "text-emerald-600 dark:text-emerald-400" : (header || headerError) ? "text-destructive" : "text-muted-foreground")}>
                {headerValid ? "Valid header" : headerError ? `Invalid header: ${headerError}` : "No header"}
              </div>
              <Textarea
                aria-label="JWT Header JSON"
                value={header}
                onChange={(e) => handleHeaderChange(e.target.value)}
                spellCheck={false}
                className="w-full h-24 resize-none bg-muted/40 font-mono text-sm overflow-y-auto"
                placeholder='{"alg": "HS256", "typ": "JWT"}'
              />
            </div>
          </div>

          {/* Payload */}
          <div className="border rounded-lg overflow-hidden bg-card flex-shrink-0">
            <div className="bg-muted/50 px-4 py-2 flex items-center justify-between border-b">
              <h3 className="text-sm font-mono font-semibold uppercase">PAYLOAD: DATA</h3>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={handleCopyJSON} aria-label="Copy payload JSON" className="h-7 px-2" disabled={!payload}>
                  <AnimatePresence mode="wait">
                    {copySuccess === 'json' ? (
                      <motion.div key="success" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center gap-1">
                        <CheckCircle className="h-3 w-3 text-green-500" /><span>Copied!</span>
                      </motion.div>
                    ) : (
                      <motion.div key="copy" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center gap-1">
                        <Copy className="h-3 w-3" /><span>COPY</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handlePayloadChange('')} className="h-7 px-2">CLEAR</Button>
              </div>
            </div>
            <div className="p-4 space-y-2">
              <div className={cn("text-xs font-medium px-2 py-1 rounded bg-muted/50", payloadValid ? "text-emerald-600 dark:text-emerald-400" : payload ? "text-destructive" : "text-muted-foreground")}>
                {payloadValid ? "Valid payload" : payload ? `Invalid payload: ${payloadError}` : "No payload"}
              </div>
              <Textarea
                aria-label="JWT Payload JSON"
                value={payload}
                onChange={(e) => handlePayloadChange(e.target.value)}
                spellCheck={false}
                className="w-full h-56 resize-none bg-muted/40 font-mono text-sm overflow-y-auto"
                placeholder='{"sub": "1234567890", "name": "John Doe", "admin": true}'
              />
            </div>
          </div>

          {/* Secret / Verify Signature */}
          <div className="border rounded-lg overflow-hidden bg-card flex-shrink-0">
            <div className="bg-muted/50 px-4 py-2 flex items-center justify-between border-b">
              <h3 className="text-sm font-mono font-semibold uppercase">VERIFY SIGNATURE / SIGN JWT</h3>
              <Button variant="ghost" size="sm" onClick={() => setSecret('')} className="h-7 px-2">CLEAR</Button>
            </div>
            <div className="p-4 space-y-3">
              <div
                role="status"
                aria-live="polite"
                className={cn("text-xs font-medium px-2 py-1 rounded bg-muted/50", statusToneClass)}
              >
                {verification.message}
              </div>
              <Textarea
                aria-label="Secret or Public Key"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                spellCheck={false}
                autoComplete="off"
                className="w-full h-20 resize-none bg-muted/40 font-mono text-sm overflow-y-auto"
                placeholder="Enter secret (HS256/384/512) or public key PEM/JWK (RS256/ES256)..."
              />
              {signature && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Signature (Base64URL)</label>
                  <div className="rounded border border-border bg-muted/40 p-2 max-h-16 overflow-y-auto">
                    <code className="text-xs font-mono break-all">{signature}</code>
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between pt-2">
                <label htmlFor="jwt-interactive-format" className="text-sm text-muted-foreground">Secret Encoding:</label>
                <select
                  id="jwt-interactive-format"
                  value={encodingFormat}
                  onChange={(e) => setEncodingFormat(e.target.value as SecretEncodingFormat)}
                  className="bg-muted border border-border rounded px-3 py-1 text-sm"
                >
                  <option value="UTF-8">UTF-8</option>
                  <option value="ASCII">ASCII</option>
                  <option value="Base64">Base64</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mx-4 mb-4">
          <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
            <AlertCircle className="h-5 w-5 text-destructive mt-0.5 flex-shrink-0" />
            <div>
              <div className="font-medium text-destructive">Error</div>
              <div className="text-sm text-destructive/80">{error}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
