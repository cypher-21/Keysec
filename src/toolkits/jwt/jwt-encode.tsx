"use client";

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Copy, CheckCircle, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { copyToClipboard, cn } from '@/lib/utils';
import { ParseUtils } from '@/lib/parse';
import { useFavorites } from '@/hooks/use-favorites';

interface JWTEncodeProps {
  onMenuToggle?: () => void;
  toolId: string;
  toolName: string;
  toolDescription: string;
}

export function JWTEncode({ onMenuToggle, toolId, toolName, toolDescription }: JWTEncodeProps) {
  const [header, setHeader] = useState('{\n  "alg": "HS256",\n  "typ": "JWT"\n}');
  const [payload, setPayload] = useState('{\n  "sub": "1234567890",\n  "name": "John Doe",\n  "admin": true,\n  "iat": 1516239022\n}');
  const [secret, setSecret] = useState('');
  const [encodedJWT, setEncodedJWT] = useState('');
  const [encodingFormat, setEncodingFormat] = useState('UTF-8');

  const [headerValid, setHeaderValid] = useState(true);
  const [headerError, setHeaderError] = useState('');
  const [payloadValid, setPayloadValid] = useState(true);
  const [payloadError, setPayloadError] = useState('');
  const [secretValid, setSecretValid] = useState(false);

  const [copySuccess, setCopySuccess] = useState(false);

  const { toast } = useToast();
  const { isFavorite, toggleFavorite } = useFavorites();
  const isToolFavorite = isFavorite(toolId);

  const validateJSON = useCallback((jsonString: string): { valid: boolean; error: string } => {
    if (!jsonString || jsonString.trim() === '') {
      return { valid: false, error: 'Cannot be empty' };
    }
    try {
      JSON.parse(jsonString);
      return { valid: true, error: '' };
    } catch (error) {
      return { valid: false, error: (error as Error).message };
    }
  }, []);

  const encodeJWT = useCallback(async () => {
    const headerValidation = validateJSON(header);
    const payloadValidation = validateJSON(payload);

    setHeaderValid(headerValidation.valid);
    setHeaderError(headerValidation.error);
    setPayloadValid(payloadValidation.valid);
    setPayloadError(payloadValidation.error);
    setSecretValid(secret.trim().length > 0);

    if (!headerValidation.valid || !payloadValidation.valid) {
      setEncodedJWT('');
      return;
    }

    if (!secret || secret.trim() === '') {
      try {
        const headerObj = JSON.parse(header);
        const payloadObj = JSON.parse(payload);
        const headerB64 = btoa(JSON.stringify(headerObj)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
        const payloadB64 = btoa(JSON.stringify(payloadObj)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
        setEncodedJWT(`${headerB64}.${payloadB64}.[signature-requires-secret]`);
      } catch {
        setEncodedJWT('');
      }
      return;
    }

    try {
      const token = await ParseUtils.jwtEncodeHS256(payload, secret, JSON.parse(header));
      setEncodedJWT(token);
    } catch (err) {
      toast({ variant: "destructive", title: "Encoding failed", description: (err as Error).message });
      setEncodedJWT('');
    }
  }, [header, payload, secret, validateJSON, toast]);

  useEffect(() => {
    void encodeJWT();
  }, [header, payload, secret, encodeJWT]);

  const handleCopyJWT = async () => {
    if (!encodedJWT || encodedJWT.includes('[signature-requires-secret]')) {
      toast({ variant: "warning", title: "Cannot copy", description: encodedJWT.includes('[signature-requires-secret]') ? "Please provide a secret to generate a valid JWT" : "No JWT token available" });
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
    setHeader('{\n  "alg": "HS256",\n  "typ": "JWT"\n}');
    setPayload('');
    setSecret('');
    setEncodedJWT('');
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Mobile Header */}
      <div className="lg:hidden bg-card border-b px-4 py-3 flex items-center gap-3">
        <h2 className="text-lg font-semibold truncate">{toolName}</h2>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={clearAll} className="h-8 px-2 text-xs">Clear All</Button>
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
            <Button variant="ghost" size="sm" onClick={() => setHeader('{\n  "alg": "HS256",\n  "typ": "JWT"\n}')} className="h-7 px-2">CLEAR</Button>
          </div>
          <div className="p-4 space-y-2">
            <div className={cn("text-xs font-medium px-2 py-1 rounded bg-muted/50", headerValid ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")}>
              {headerValid ? "Valid Header" : `Invalid Header: ${headerError}`}
            </div>
            <Textarea
              value={header}
              onChange={(e) => setHeader(e.target.value)}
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
              value={payload}
              onChange={(e) => setPayload(e.target.value)}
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
            <div className={cn("text-xs font-medium px-2 py-1 rounded bg-muted/50", headerValid ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")}>
              {secretValid ? "Valid Secret" : "No Secret Provided (JWT Will Be Unsigned)"}
            </div>
            <Textarea
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              className="w-full h-20 resize-none bg-muted/40 font-mono text-sm overflow-y-auto"
              placeholder="Enter your secret key..."
            />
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

        {/* Encoded JWT Output */}
        {encodedJWT && (
          <div className="border rounded-lg overflow-hidden bg-card">
            <div className="bg-muted/50 px-4 py-2 flex items-center justify-between border-b">
              <h3 className="text-sm font-mono font-semibold uppercase">ENCODED JWT</h3>
              <Button variant="ghost" size="sm" onClick={handleCopyJWT} className="h-7 px-2">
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
