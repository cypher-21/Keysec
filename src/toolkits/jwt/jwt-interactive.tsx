"use client";

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Copy, CheckCircle, AlertCircle, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { copyToClipboard, cn } from '@/lib/utils';
import { ParseUtils } from '@/lib/parse';
import { useFavorites } from '@/hooks/use-favorites';

interface JWTInteractiveProps {
  onMenuToggle?: () => void;
  toolId: string;
  toolName: string;
  toolDescription: string;
}

export function JWTInteractive({ onMenuToggle, toolId, toolName, toolDescription }: JWTInteractiveProps) {
  const [jwtToken, setJwtToken] = useState('');
  const [header, setHeader] = useState('');
  const [payload, setPayload] = useState('');
  const [signature, setSignature] = useState('');
  const [originalSignature, setOriginalSignature] = useState('');
  const [secret, setSecret] = useState('');
  const [encodingFormat, setEncodingFormat] = useState('UTF-8');
  const [error, setError] = useState('');
  const [copySuccess, setCopySuccess] = useState<'jwt' | 'json' | null>(null);
  const [lastEditedSide, setLastEditedSide] = useState<'jwt' | 'json' | null>(null);

  const [headerValid, setHeaderValid] = useState(false);
  const [headerError, setHeaderError] = useState('');
  const [payloadValid, setPayloadValid] = useState(false);
  const [payloadError, setPayloadError] = useState('');
  const [secretValid, setSecretValid] = useState(false);

  const { toast } = useToast();
  const { isFavorite, toggleFavorite } = useFavorites();
  const isToolFavorite = isFavorite(toolId);

  const validateJSON = useCallback((jsonString: string): { valid: boolean; error: string } => {
    if (!jsonString || jsonString.trim() === '') {
      return { valid: false, error: '' };
    }
    try {
      JSON.parse(jsonString);
      return { valid: true, error: '' };
    } catch (error) {
      return { valid: false, error: (error as Error).message };
    }
  }, []);

  const decodeJWT = useCallback((token: string) => {
    if (!token || token.trim() === '') {
      setHeader('');
      setPayload('');
      setSignature('');
      setError('');
      setHeaderValid(false);
      setPayloadValid(false);
      return;
    }

    try {
      const decoded = ParseUtils.jwtDecode(token);
      const headerJson = JSON.stringify(decoded.header, null, 2);
      const payloadJson = JSON.stringify(decoded.payload, null, 2);

      setHeader(headerJson);
      setPayload(payloadJson);
      setSignature(decoded.signature);
      setOriginalSignature(decoded.signature);
      setError('');
      setHeaderValid(true);
      setHeaderError('');
      setPayloadValid(true);
      setPayloadError('');
    } catch (error) {
      setError((error as Error).message);
      setHeader('');
      setPayload('');
      setSignature('');
      setOriginalSignature('');
      setHeaderValid(false);
      setPayloadValid(false);
    }
  }, []);

  const encodeJWT = useCallback(async (headerJson: string, payloadJson: string, secretKey: string, origSignature: string) => {
    const headerValidation = validateJSON(headerJson);
    const payloadValidation = validateJSON(payloadJson);

    setHeaderValid(headerValidation.valid);
    setHeaderError(headerValidation.error);
    setPayloadValid(payloadValidation.valid);
    setPayloadError(payloadValidation.error);
    setSecretValid(secretKey.trim().length > 0);

    if (!payloadJson || payloadJson.trim() === '') {
      setJwtToken('');
      setError('');
      return;
    }

    if (!headerValidation.valid || !payloadValidation.valid) {
      setJwtToken('');
      return;
    }

    try {
      const headerObj = headerJson ? JSON.parse(headerJson) : { alg: 'HS256', typ: 'JWT' };
      const payloadObj = JSON.parse(payloadJson);

      if (!secretKey) {
        const headerB64 = btoa(JSON.stringify(headerObj)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
        const payloadB64 = btoa(JSON.stringify(payloadObj)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
        const sigPart = origSignature || '[signature-requires-secret]';
        setJwtToken(`${headerB64}.${payloadB64}.${sigPart}`);
        setSignature(origSignature);
        setError('');
      } else {
        const token = await ParseUtils.jwtEncodeHS256(payloadJson, secretKey, headerObj);
        setJwtToken(token);
        const parts = token.split('.');
        if (parts.length === 3) {
          setSignature(parts[2]);
        }
        setError('');
      }
    } catch (error) {
      setError((error as Error).message);
    }
  }, [validateJSON]);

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

  // Decode JWT when JWT token changes (user edited left side)
  useEffect(() => {
    if (lastEditedSide === 'jwt') {
      decodeJWT(jwtToken);
    }
  }, [jwtToken, lastEditedSide, decodeJWT]);

  // Encode to JWT when JSON changes (user edited right side) OR on initial load with data
  useEffect(() => {
    // Only encode if we're not currently editing the JWT itself
    // OR if we have header/payload data but no JWT (initial state)
    if (lastEditedSide === 'json' || (!jwtToken && (header || payload))) {
      void encodeJWT(header, payload, secret, originalSignature);
    }
  }, [header, payload, secret, lastEditedSide, originalSignature, encodeJWT, jwtToken]);

  const handleCopyJWT = async () => {
    if (!jwtToken || jwtToken.includes('[signature-requires-secret]')) {
      toast({ variant: "warning", title: "Cannot copy", description: jwtToken.includes('[signature-requires-secret]') ? "Please provide a secret to generate a valid JWT" : "No JWT token available" });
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
    setOriginalSignature('');
    setSecret('');
    setError('');
    setLastEditedSide(null);
    setHeaderValid(false);
    setPayloadValid(false);
    setSecretValid(false);
    toast({ variant: "info", title: "Cleared" });
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Mobile Header */}
      <div className="lg:hidden bg-card border-b px-4 py-3 flex items-center gap-3">
        <h2 className="text-lg font-semibold truncate">{toolName}</h2>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleClear} className="h-8 px-2 text-xs">Clear All</Button>
          <Button variant="ghost" size="sm" onClick={handleToggleFavorite} className={cn("h-8 w-8 p-0", isToolFavorite && "text-warning")}>
            <Star className={cn("h-4 w-4", isToolFavorite && "fill-current")} />
          </Button>
          {onMenuToggle && (
            <Button variant="ghost" size="sm" onClick={onMenuToggle} className="h-8 w-8 p-0">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </Button>
          )}
        </div>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:block p-6 border-b">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-2xl font-bold">{toolName}</h2>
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

      {/* Main Content - Fixed Height Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4 p-4 overflow-hidden">
        {/* Left: JWT Token */}
        <div className="flex flex-col gap-4 min-h-0">
          <div className="border rounded-lg overflow-hidden bg-card flex flex-col h-full">
            <div className="bg-muted/50 px-4 py-2 flex items-center justify-between border-b flex-shrink-0">
              <h3 className="text-sm font-mono font-semibold uppercase">ENCODED JWT TOKEN</h3>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={handleCopyJWT} className="h-7 px-2" disabled={!jwtToken || jwtToken.includes('[signature-requires-secret]')}>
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
                <Button variant="ghost" size="sm" onClick={() => setJwtToken('')} className="h-7 px-2">CLEAR</Button>
              </div>
            </div>
            <div className="p-4 flex-1 overflow-hidden">
              <Textarea
                placeholder="Paste JWT token here (e.g., eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...)"
                value={jwtToken}
                onChange={(e) => handleJWTChange(e.target.value)}
                className="w-full h-full resize-none bg-muted/40 font-mono text-sm overflow-y-auto"
              />
            </div>
          </div>
        </div>

        {/* Right: Header, Payload, Secret */}
        <div className="flex flex-col gap-4 min-h-0 overflow-y-auto">
          {/* Header */}
          <div className="border rounded-lg overflow-hidden bg-card flex-shrink-0">
            <div className="bg-muted/50 px-4 py-2 flex items-center justify-between border-b">
              <h3 className="text-sm font-mono font-semibold uppercase">HEADER: ALGORITHM & TOKEN TYPE</h3>
              <Button variant="ghost" size="sm" onClick={() => setHeader('')} className="h-7 px-2">CLEAR</Button>
            </div>
            <div className="p-4 space-y-2">
              <div className={cn("text-xs font-medium px-2 py-1 rounded bg-muted/50", headerValid ? "text-emerald-600 dark:text-emerald-400" : header ? "text-destructive" : "text-muted-foreground")}>
                {headerValid ? "Valid header" : header ? `Invalid header: ${headerError}` : "No header"}
              </div>
              <Textarea
                value={header}
                onChange={(e) => handleHeaderChange(e.target.value)}
                className="w-full h-24 resize-none bg-muted/40 font-mono text-sm overflow-y-auto"
                placeholder='{"alg": "HS256", "typ": "JWT"}'
              />
            </div>
          </div>

          {/* Payload - LARGEST */}
          <div className="border rounded-lg overflow-hidden bg-card flex-shrink-0">
            <div className="bg-muted/50 px-4 py-2 flex items-center justify-between border-b">
              <h3 className="text-sm font-mono font-semibold uppercase">PAYLOAD: DATA</h3>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={handleCopyJSON} className="h-7 px-2" disabled={!payload}>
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
                <Button variant="ghost" size="sm" onClick={() => setPayload('')} className="h-7 px-2">CLEAR</Button>
              </div>
            </div>
            <div className="p-4 space-y-2">
              <div className={cn("text-xs font-medium px-2 py-1 rounded bg-muted/50", payloadValid ? "text-emerald-600 dark:text-emerald-400" : payload ? "text-destructive" : "text-muted-foreground")}>
                {payloadValid ? "Valid payload" : payload ? `Invalid payload: ${payloadError}` : "No payload"}
              </div>
              <Textarea
                value={payload}
                onChange={(e) => handlePayloadChange(e.target.value)}
                className="w-full h-64 resize-none bg-muted/40 font-mono text-sm overflow-y-auto"
                placeholder='{"sub": "1234567890", "name": "John Doe", "admin": true}'
              />
            </div>
          </div>

          {/* Secret */}
          <div className="border rounded-lg overflow-hidden bg-card flex-shrink-0">
            <div className="bg-muted/50 px-4 py-2 flex items-center justify-between border-b">
              <h3 className="text-sm font-mono font-semibold uppercase">VERIFY SIGNATURE / SIGN JWT</h3>
              <Button variant="ghost" size="sm" onClick={() => setSecret('')} className="h-7 px-2">CLEAR</Button>
            </div>
            <div className="p-4 space-y-3">
              <div className={cn("text-xs font-medium px-2 py-1 rounded bg-muted/50", headerValid ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")}>
                {secretValid ? "Valid Secret - JWT Will Be Signed" : "No Secret Provided (UNSIGNED)"}
              </div>
              <Textarea
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                className="w-full h-20 resize-none bg-muted/40 font-mono text-sm overflow-y-auto"
                placeholder="Enter your secret key..."
              />
              {signature && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Signature</label>
                  <div className="rounded border border-border bg-muted/40 p-2 max-h-16 overflow-y-auto">
                    <code className="text-xs font-mono break-all">{signature}</code>
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between pt-2">
                <label className="text-sm text-muted-foreground">Encoding Format:</label>
                <select value={encodingFormat} onChange={(e) => setEncodingFormat(e.target.value)} className="bg-muted border border-border rounded px-3 py-1 text-sm">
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
