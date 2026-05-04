'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { generateKey, exportKey, encrypt } from '@/lib/crypto';
import { TTL_OPTIONS, TTL_LABELS, MAX_PASTE_SIZE } from '@/lib/constants';
import { Copy, CheckCircle2, List } from 'lucide-react';
import Link from 'next/link';

export default function Home() {
  const [content, setContent] = useState('');
  const [ttl, setTtl] = useState(TTL_OPTIONS.ONE_HOUR.toString());
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pasteUrl, setPasteUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const contentLength = new TextEncoder().encode(content).length;
  const isOverLimit = contentLength > MAX_PASTE_SIZE;

  const handleCreate = async () => {
    if (!content.trim() || isOverLimit) return;

    setIsSubmitting(true);
    try {
      // Generate encryption key
      const key = await generateKey();
      const keyString = await exportKey(key);

      // Encrypt content
      const { ciphertext, iv } = await encrypt(content, key);

      // Send to API
      const response = await fetch('/api/pastes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          encrypted_content: ciphertext,
          iv,
          ttl_seconds: parseInt(ttl),
          password: password || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create paste');
      }

      const data = await response.json();
      const url = `${window.location.origin}/${data.id}#${keyString}`;
      setPasteUrl(url);
    } catch (error) {
      console.error('Error creating paste:', error);
      alert('Failed to create paste. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(pasteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReset = () => {
    setContent('');
    setPassword('');
    setPasteUrl('');
    setTtl(TTL_OPTIONS.ONE_HOUR.toString());
    setCopied(false);
  };

  if (pasteUrl) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-gray-900 to-gray-800">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <CardTitle className="text-2xl flex items-center gap-2">
              <span className="text-2xl">🔥</span> Paste Created
            </CardTitle>
            <CardDescription>
              Share this URL. It will self-destruct after being viewed once.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Your Burn Paste URL</Label>
              <div className="flex gap-2">
                <Input
                  value={pasteUrl}
                  readOnly
                  className="font-mono text-sm"
                />
                <Button
                  onClick={handleCopy}
                  variant="outline"
                  className="shrink-0"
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
            </div>
            <div className="p-4 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-900 rounded-md">
              <p className="text-sm text-amber-800 dark:text-amber-200">
                <strong>Warning:</strong> This paste will be permanently destroyed after the recipient views it. Make sure to save a copy if you need it.
              </p>
            </div>
            <Button onClick={handleReset} variant="outline" className="w-full">
              Create Another Paste
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-gray-900 to-gray-800">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-3xl flex items-center gap-2">
                <span className="text-3xl">🔥</span> BurnPaste
              </CardTitle>
              <CardDescription>
                Share text that self-destructs after reading
              </CardDescription>
            </div>
            <Link href="/dashboard">
              <Button variant="outline" size="sm">
                <List className="h-4 w-4 mr-2" />
                My Pastes
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="content">Paste Content</Label>
            <Textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste your secret here..."
              className="min-h-[200px] font-mono"
              disabled={isSubmitting}
            />
            <div className="flex justify-between text-sm">
              <span className={isOverLimit ? 'text-red-500' : 'text-muted-foreground'}>
                {contentLength.toLocaleString()} / {MAX_PASTE_SIZE.toLocaleString()} bytes
              </span>
              {isOverLimit && (
                <span className="text-red-500">Content exceeds maximum size</span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ttl">Time to Live</Label>
            <Select value={ttl} onValueChange={(value) => setTtl(value || TTL_OPTIONS.ONE_HOUR.toString())} disabled={isSubmitting}>
              <SelectTrigger id="ttl">
                <SelectValue>
                  {TTL_LABELS[parseInt(ttl) as keyof typeof TTL_LABELS]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TTL_OPTIONS.ONE_HOUR.toString()}>
                  {TTL_LABELS[TTL_OPTIONS.ONE_HOUR]}
                </SelectItem>
                <SelectItem value={TTL_OPTIONS.ONE_DAY.toString()}>
                  {TTL_LABELS[TTL_OPTIONS.ONE_DAY]}
                </SelectItem>
                <SelectItem value={TTL_OPTIONS.ONE_WEEK.toString()}>
                  {TTL_LABELS[TTL_OPTIONS.ONE_WEEK]}
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              The paste will expire after this duration if not viewed
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password Protection (Optional)</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter a password to protect this paste"
              disabled={isSubmitting}
            />
            <p className="text-xs text-muted-foreground">
              Add an extra layer of security - viewers will need this password
            </p>
          </div>

          <Button
            onClick={handleCreate}
            disabled={!content.trim() || isOverLimit || isSubmitting}
            className="w-full"
            size="lg"
          >
            {isSubmitting ? 'Creating...' : 'Create Burn Paste'}
          </Button>

          <div className="p-4 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-900 rounded-md">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              <strong>Privacy:</strong> Your content is encrypted in your browser before being sent. The server never sees your plaintext data.
            </p>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
