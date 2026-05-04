'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Trash2, Clock, Shield, RefreshCw } from 'lucide-react';
import Link from 'next/link';

interface Paste {
  id: string;
  created_at: number;
  expires_at: number;
  has_password: boolean;
}

export default function DashboardPage() {
  const [pastes, setPastes] = useState<Paste[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchPastes = async () => {
    try {
      const response = await fetch('/api/pastes/mine');
      if (response.ok) {
        const data = await response.json();
        setPastes(data.pastes);
      }
    } catch (error) {
      console.error('Error fetching pastes:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPastes();

    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchPastes, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to burn this paste?')) {
      return;
    }

    setDeleting(id);
    try {
      const response = await fetch(`/api/pastes/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setPastes((prev) => prev.filter((p) => p.id !== id));
      } else {
        alert('Failed to delete paste');
      }
    } catch (error) {
      console.error('Error deleting paste:', error);
      alert('Failed to delete paste');
    } finally {
      setDeleting(null);
    }
  };

  const formatRelativeTime = (timestamp: number) => {
    const now = Math.floor(Date.now() / 1000);
    const diff = timestamp - now;

    if (diff < 0) return 'Expired';

    const hours = Math.floor(diff / 3600);
    const minutes = Math.floor((diff % 3600) / 60);

    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h`;
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  };

  const formatCreatedTime = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-gray-900 to-gray-800">
        <Card className="w-full max-w-4xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-center py-12">
              <div className="text-center space-y-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                <p className="text-muted-foreground">Loading pastes...</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-4 bg-gradient-to-br from-gray-900 to-gray-800">
      <div className="max-w-4xl mx-auto space-y-4 py-8">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <span className="text-2xl">🔥</span> My Pastes
                </CardTitle>
                <CardDescription>
                  Your active burn pastes. These will self-destruct when viewed or after expiry.
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchPastes}
                  disabled={loading}
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
                <Link href="/">
                  <Button size="sm">Create New</Button>
                </Link>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {pastes.length === 0 ? (
              <div className="text-center py-12">
                <div className="space-y-4">
                  <div className="text-4xl">📝</div>
                  <div>
                    <h3 className="text-lg font-semibold mb-2">No active pastes</h3>
                    <p className="text-muted-foreground mb-4">
                      Create your first burn paste to get started
                    </p>
                    <Link href="/">
                      <Button>Create a Paste</Button>
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-900">
                  <AlertDescription className="text-sm text-blue-800 dark:text-blue-200">
                    <strong>Note:</strong> Only the paste ID is shown here. The full URL with encryption key was displayed when you created the paste.
                  </AlertDescription>
                </Alert>

                {pastes.map((paste) => (
                  <Card key={paste.id}>
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <code className="text-sm font-mono bg-muted px-2 py-1 rounded">
                              {paste.id}
                            </code>
                            {paste.has_password && (
                              <span className="flex items-center gap-1 text-xs bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 px-2 py-1 rounded">
                                <Shield className="h-3 w-3" />
                                Protected
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span>Created {formatCreatedTime(paste.created_at)}</span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              Expires in {formatRelativeTime(paste.expires_at)}
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(paste.id)}
                          disabled={deleting === paste.id}
                          className="shrink-0"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          {deleting === paste.id ? 'Burning...' : 'Burn Now'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
