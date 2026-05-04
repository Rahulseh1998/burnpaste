'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { importKey, decrypt } from '@/lib/crypto';
import { Copy, CheckCircle2, AlertCircle, Flame } from 'lucide-react';
import Link from 'next/link';

type PasteState = 'loading' | 'ready' | 'revealed' | 'burned' | 'error';

export default function ViewPastePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [state, setState] = useState<PasteState>('loading');
  const [decryptedContent, setDecryptedContent] = useState('');
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [hasPassword, setHasPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    checkPasteExists();
  }, [id]);

  const checkPasteExists = async () => {
    try {
      const response = await fetch(`/api/pastes/${id}`);

      if (response.status === 404) {
        setState('burned');
        return;
      }

      if (!response.ok) {
        setState('error');
        setErrorMessage('Failed to check paste status');
        return;
      }

      const data = await response.json();
      setHasPassword(data.has_password);
      setState('ready');
    } catch (error) {
      console.error('Error checking paste:', error);
      setState('error');
      setErrorMessage('Failed to connect to server');
    }
  };

  const handleReveal = async () => {
    try {
      setPasswordError('');

      // Get encryption key from URL fragment
      const hash = window.location.hash.substring(1);
      if (!hash) {
        setState('error');
        setErrorMessage('No encryption key found in URL');
        return;
      }

      // View and burn the paste
      const response = await fetch(`/api/pastes/${id}/view`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: password || undefined,
        }),
      });

      if (response.status === 404) {
        setState('burned');
        return;
      }

      if (response.status === 401 || response.status === 403) {
        const error = await response.json();
        setPasswordError(error.error);
        return;
      }

      if (!response.ok) {
        setState('error');
        setErrorMessage('Failed to retrieve paste');
        return;
      }

      const data = await response.json();

      // Decrypt the content
      const key = await importKey(hash);
      const plaintext = await decrypt(data.encrypted_content, data.iv, key);

      setDecryptedContent(plaintext);
      setState('revealed');
    } catch (error) {
      console.error('Error revealing paste:', error);
      setState('error');
      setErrorMessage('Failed to decrypt content. The encryption key may be invalid.');
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(decryptedContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (state === 'loading') {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-gray-900 to-gray-800">
        <Card className="w-full max-w-2xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-center py-12">
              <div className="text-center space-y-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                <p className="text-muted-foreground">Checking paste...</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (state === 'burned') {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-gray-900 to-gray-800">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <CardTitle className="text-2xl flex items-center gap-2">
              <Flame className="h-6 w-6 text-orange-500" />
              Paste Burned
            </CardTitle>
            <CardDescription>
              This paste has been destroyed
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                This paste has been burned or does not exist. Pastes can only be viewed once and are permanently destroyed after viewing.
              </AlertDescription>
            </Alert>
            <Link href="/">
              <Button variant="outline" className="w-full">
                Create a New Paste
              </Button>
            </Link>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (state === 'error') {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-gray-900 to-gray-800">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <CardTitle className="text-2xl flex items-center gap-2">
              <AlertCircle className="h-6 w-6 text-red-500" />
              Error
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
            <Link href="/">
              <Button variant="outline" className="w-full">
                Go Home
              </Button>
            </Link>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (state === 'ready') {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-gray-900 to-gray-800">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <CardTitle className="text-2xl flex items-center gap-2">
              <span className="text-2xl">🔥</span> View Burn Paste
            </CardTitle>
            <CardDescription>
              This paste will be destroyed after viewing
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert className="bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-900">
              <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <AlertDescription className="text-amber-800 dark:text-amber-200">
                <strong>Warning:</strong> Once you reveal this paste, it will be permanently destroyed. Make sure you&apos;re ready to view it.
              </AlertDescription>
            </Alert>

            {hasPassword && (
              <div className="space-y-2">
                <Label htmlFor="password">Password Required</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && password) {
                      handleReveal();
                    }
                  }}
                />
                {passwordError && (
                  <p className="text-sm text-red-500">{passwordError}</p>
                )}
              </div>
            )}

            <Button
              onClick={handleReveal}
              disabled={hasPassword && !password}
              className="w-full"
              size="lg"
            >
              Reveal and Burn
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  // state === 'revealed'
  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-gray-900 to-gray-800">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-2xl flex items-center gap-2">
            <CheckCircle2 className="h-6 w-6 text-green-500" />
            Paste Content
          </CardTitle>
          <CardDescription>
            This paste has been permanently destroyed
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Decrypted Content</span>
              <Button
                onClick={handleCopy}
                variant="outline"
                size="sm"
              >
                {copied ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 mr-2" />
                    Copy
                  </>
                )}
              </Button>
            </div>
            <Textarea
              value={decryptedContent}
              readOnly
              className="min-h-[300px] font-mono"
            />
          </div>
          <Alert>
            <AlertDescription>
              This paste has been permanently destroyed and cannot be viewed again. Make sure to save a copy if needed.
            </AlertDescription>
          </Alert>
          <Link href="/">
            <Button variant="outline" className="w-full">
              Create a New Paste
            </Button>
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
