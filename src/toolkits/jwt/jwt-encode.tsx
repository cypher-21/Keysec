"use client";

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { SidebarToggle } from '@/components/sidebar-toggle';
import { Textarea } from '@/components/ui/textarea';
import { Copy, CheckCircle, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { copyToClipboard, cn } from '@/lib/utils';
import { useFavorites } from '@/hooks/use-favorites';
import {
  decodeSecretBytes,
  encodeBase64Url,
  isJsonObject,
  signJwtHmac,
  utf8Encode,
  type SecretEncodingFormat,
} from './utils';

interface JWTEncodeProps {
  toolId: string;
  toolName: string;
  toolDescription: string;
}

const DEFAULT_HEADER = '{\n  "alg": "HS256",\n  "typ": "JWT"\n}';
const DEFAULT_PAYLOAD = '{\n  "sub": "1234567890",\n  "name": "John Doe",\n  "admin": true,\n  "iat": 1516239022\n}';

export function JWTEncode({ toolId, toolName, toolDescription }: JWTEncodeProps) {
  const [header, setHeader] = useState(DEFAULT_HEADER);
  const [payload, setPayload] = useState(DEFAULT_PAYLOAD);
  const [secret, setSecret] = useState('');
  const [encodedJWT, setEncodedJWT] = useState('');
  const [encodingFormat, setEncodingFormat] = useState<SecretEncodingFormat>('UTF-8');

  const [headerValid, setHeaderValid] = useState(true);
  const [headerError, setHeaderError] = useState('');
  const [payloadValid, setPayloadValid] = useState(true);
  const [payloadError, setPayloadError] = useState('');
  const [secretValid, setSecretValid] = useState(false);
  const [secretError, setSecretError] = useState('');

  const [copySuccess, setCopySuccess] = useState(false);

  const { toast } = useToast();
  const { isFavorite, toggleFavorite } = useFavorites();
  const isToolFavorite = isFavorite(toolId);

  const validateHeader = useCallback((jsonString: string): { valid: boolean; error: string; parsed?: Record<string, unknown> } => {
    if (!jsonString || jsonString.trim() === '') {
      return { valid: false, error: 'Cannot be empty' };
    }
    try {
      const parsed: unknown = JSON.parse(jsonString);
      if (!isJsonObject(parsed)) {
        return { valid: false, error: 'Header must be a JSON object' };
      }
      if (parsed.alg !== 'HS256') {
        return { valid: false, error: 'Header "alg" must be "HS256" for this encoder' };
      }
      return { valid: true, error: '', parsed };
    } catch (error) {
      return { valid: false, error: (error as Error).message };
    }
  }, []);

  const validatePayload = useCallback((jsonString: string): { valid: boolean; error: string; parsed?: Record<string, unknown> } => {
    if (!jsonString || jsonString.trim() === '') {
      return { valid: false, error: 'Cannot be empty' };
    }
    try {
      const parsed: unknown = JSON.parse(jsonString);
      if (!isJsonObject(parsed)) {
        return { valid: false, error: 'Payload must be a JSON object' };
      }
      return { valid: true, error: '', parsed };
    } catch (error) {
      return { valid: false, error: (error as Error).message };
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      setEncodedJWT('');
      setSecretValid(false);
      setSecretError('');
      const headerValidation = validateHeader(header);
      const payloadValidation = validatePayload(payload);

      setHeaderValid(headerValidation.valid);
      setHeaderError(headerValidation.error);
      setPayloadValid(payloadValidation.valid);
      setPayloadError(payloadValidation.error);

      if (!headerValidation.valid || !payloadValidation.valid || !headerValidation.parsed || !payloadValidation.parsed) {
        setEncodedJWT('');
        return;
      }

      if (!secret) {
        setSecretValid(false);
        setSecretError('');
        const headerB64 = encodeBase64Url(utf8Encode(JSON.stringify(headerValidation.parsed)));
        const payloadB64 = encodeBase64Url(utf8Encode(JSON.stringify(payloadValidation.parsed)));
        setEncodedJWT(`${headerB64}.${payloadB64}.[signature-requires-secret]`);
        return;
      }

      let secretBytes: Uint8Array;
      try {
        secretBytes = decodeSecretBytes(secret, encodingFormat);
      } catch (err) {
        setSecretValid(false);
        setSecretError((err as Error).message);
        setEncodedJWT('');
        return;
      }

      try {
        const token = await signJwtHmac(headerValidation.parsed, payloadValidation.parsed, secretBytes, 'HS256');
        if (cancelled) return;
        setSecretValid(true);
        setSecretError('');
        setEncodedJWT(token);
      } catch (err) {
        if (cancelled) return;
        setSecretValid(false);
        setSecretError((err as Error).message);
        setEncodedJWT('');
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [header, payload, secret, encodingFormat, validateHeader, validatePayload]);

  const isUnsignedPreview = !encodedJWT || encodedJWT.includes('[signature-requires-secret]');

  const handleCopyJWT = async () => {
    if (isUnsignedPreview) {
      toast({
        variant: "warning",
        title: "Cannot copy",
        description: encodedJWT.includes('[signature-requires-secret]')
          ? "Please provide a secret to generate a signed JWT"
          : "No JWT token available",
      });
      return;
    }
    try {
      await copyToClipboard(encodedJWT);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
      toast({ variant: "success", title: "Copied to clipboard" });
    } catch {
      toast({ variant: "destructive", title: "Copy failed" });
    }
  };

  const handleToggleFavorite = () => {
    toggleFavorite(toolId);
    toast({ variant: !isToolFavorite ? "success" : "info", title: !isToolFavorite ? "Added to favorites" : "Removed from favorites" });
  };

  const clearAll = () => {
    setHeader(DEFAULT_HEADER);
    setPayload('');
    setSecret('');
    setEncodingFormat('UTF-8');
    setEncodedJWT('');
    setSecretError('');
    setSecretValid(false);
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Mobile Header */}
      <div className="lg:hidden bg-card border-b px-4 py-3 flex items-center gap-3">
        <SidebarToggle />
        <h2 className="text-lg font-semibold truncate">{toolName}</h2>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={clearAll} className="h-8 px-2 text-xs">Clear All</Button>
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
            <Button variant="outline" size="sm" onClick={clearAll}>Clear All</Button>
          </div>
        </div>
        <p className="text-muted-foreground">{toolDescription}</p>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Header Section */}
        <div className="border rounded-lg overflow-hidden bg-card">
          <div className="bg-muted/50 px-4 py-2 flex items-center justify-between border-b">
            <h3 className="text-sm font-mono font-semibold uppercase">HEADER: ALGORITHM & TOKEN TYPE</h3>
            <Button variant="ghost" size="sm" onClick={() => setHeader(DEFAULT_HEADER)} className="h-7 px-2">RESET</Button>
          </div>
          <div className="p-4 space-y-2">
            <div className={cn("text-xs font-medium px-2 py-1 rounded bg-muted/50", headerValid ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")}>
              {headerValid ? "Valid Header (HS256)" : `Invalid Header: ${headerError}`}
            </div>
            <Textarea
              aria-label="JWT Header JSON"
              value={header}
              onChange={(e) => setHeader(e.target.value)}
              spellCheck={false}
              className="w-full h-24 resize-none bg-muted/40 font-mono text-sm overflow-y-auto"
              placeholder='{"alg": "HS256", "typ": "JWT"}'
            />
          </div>
        </div>

        {/* Payload Section */}
        <div className="border rounded-lg overflow-hidden bg-card">
          <div className="bg-muted/50 px-4 py-2 flex items-center justify-between border-b">
            <h3 className="text-sm font-mono font-semibold uppercase">PAYLOAD: DATA</h3>
            <Button variant="ghost" size="sm" onClick={() => setPayload('')} className="h-7 px-2">CLEAR</Button>
          </div>
          <div className="p-4 space-y-2">
            <div className={cn("text-xs font-medium px-2 py-1 rounded bg-muted/50", payloadValid ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")}>
              {payloadValid ? "Valid Payload" : `Invalid Payload: ${payloadError}`}
            </div>
            <Textarea
              aria-label="JWT Payload JSON"
              value={payload}
              onChange={(e) => setPayload(e.target.value)}
              spellCheck={false}
              className="w-full h-64 resize-none bg-muted/40 font-mono text-sm overflow-y-auto"
              placeholder='{"sub": "1234567890", "name": "John Doe"}'
            />
          </div>
        </div>

        {/* Secret Section */}
        <div className="border rounded-lg overflow-hidden bg-card">
          <div className="bg-muted/50 px-4 py-2 flex items-center justify-between border-b">
            <h3 className="text-sm font-mono font-semibold uppercase">SIGN JWT: SECRET</h3>
            <Button variant="ghost" size="sm" onClick={() => setSecret('')} className="h-7 px-2">CLEAR</Button>
          </div>
          <div className="p-4 space-y-3">
            <div
              role="status"
              aria-live="polite"
              className={cn(
                "text-xs font-medium px-2 py-1 rounded bg-muted/50",
                secretError
                  ? "text-destructive"
                  : secretValid
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-600 dark:text-amber-400"
              )}
            >
              {secretError
                ? `Invalid Secret (${encodingFormat}): ${secretError}`
                : secretValid
                  ? `Signed with HS256 (${encodingFormat} secret)`
                  : "No secret provided — preview is UNSIGNED (not a signed JWT)"}
            </div>
            <Textarea
              aria-label="Signing Secret"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              spellCheck={false}
              autoComplete="off"
              className="w-full h-20 resize-none bg-muted/40 font-mono text-sm overflow-y-auto"
              placeholder="Enter your secret key..."
            />
            <div className="flex items-center justify-between pt-2">
              <label htmlFor="jwt-encode-format" className="text-sm text-muted-foreground">Secret Encoding:</label>
              <select
                id="jwt-encode-format"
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

        {/* Encoded JWT Output */}
        {encodedJWT && (
          <div className="border rounded-lg overflow-hidden bg-card">
            <div className="bg-muted/50 px-4 py-2 flex items-center justify-between border-b">
              <h3 className="text-sm font-mono font-semibold uppercase">
                {isUnsignedPreview ? 'UNSIGNED JWT PREVIEW' : 'SIGNED JWT (HS256)'}
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopyJWT}
                disabled={isUnsignedPreview}
                aria-label="Copy encoded JWT"
                className="h-7 px-2"
              >
                <AnimatePresence mode="wait">
                  {copySuccess ? (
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
            </div>
            <div className="p-4">
              <div className="bg-muted/40 rounded p-3 font-mono text-sm break-all max-h-32 overflow-y-auto">
                {encodedJWT}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
