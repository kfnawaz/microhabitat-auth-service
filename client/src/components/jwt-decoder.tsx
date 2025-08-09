import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Code, Copy, AlertTriangle, CheckCircle, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function JWTDecoder() {
  const [token, setToken] = useState("");
  const [decodedToken, setDecodedToken] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const decodeToken = () => {
    if (!token.trim()) {
      setError("Please enter a JWT token");
      setDecodedToken(null);
      return;
    }

    try {
      // Basic JWT decoding (header.payload.signature)
      const parts = token.split(".");
      if (parts.length !== 3) {
        throw new Error("Invalid JWT format");
      }

      const header = JSON.parse(atob(parts[0]));
      const payload = JSON.parse(atob(parts[1]));

      setDecodedToken({ header, payload });
      setError(null);
      
      toast({
        title: "Token decoded successfully",
        description: "JWT token has been decoded and validated.",
      });
    } catch (err) {
      setError("Invalid JWT token format");
      setDecodedToken(null);
      toast({
        title: "Decoding failed",
        description: "The provided token is not a valid JWT.",
        variant: "destructive",
      });
    }
  };

  const copyDecoded = () => {
    if (decodedToken) {
      navigator.clipboard.writeText(JSON.stringify(decodedToken, null, 2));
      toast({
        title: "Copied to clipboard",
        description: "Decoded token has been copied to your clipboard.",
      });
    }
  };

  const isTokenExpired = () => {
    if (!decodedToken?.payload?.exp) return null;
    const now = Math.floor(Date.now() / 1000);
    return now > decodedToken.payload.exp;
  };

  const getTimeUntilExpiry = () => {
    if (!decodedToken?.payload?.exp) return null;
    const now = Math.floor(Date.now() / 1000);
    const timeLeft = decodedToken.payload.exp - now;
    
    if (timeLeft <= 0) return "Expired";
    
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    
    if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    }
    return `${seconds}s`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Code className="h-5 w-5" />
          <span>JWT Token Decoder</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div>
              <Label htmlFor="jwt-token">JWT Token</Label>
              <Textarea
                id="jwt-token"
                placeholder="eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="font-mono text-sm h-32"
              />
            </div>
            <Button onClick={decodeToken} className="w-full">
              <Code className="h-4 w-4 mr-2" />
              Decode Token
            </Button>
            
            {error && (
              <div className="flex items-center space-x-2 text-red-600 dark:text-red-400 text-sm">
                <AlertTriangle className="h-4 w-4" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Decoded Payload</Label>
              {decodedToken && (
                <Button variant="outline" size="sm" onClick={copyDecoded}>
                  <Copy className="h-4 w-4 mr-2" />
                  Copy
                </Button>
              )}
            </div>
            
            <div className="bg-gray-900 dark:bg-gray-800 rounded-lg p-4 h-32 overflow-y-auto">
              <pre className="text-green-400 dark:text-green-300 font-mono text-xs">
                <code>
                  {decodedToken 
                    ? JSON.stringify(decodedToken.payload, null, 2)
                    : "Decoded token will appear here..."
                  }
                </code>
              </pre>
            </div>

            {decodedToken && (
              <div className="space-y-3">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-3 w-3 text-green-500" />
                    <span className="text-sm text-gray-600 dark:text-gray-400">Valid Format</span>
                  </div>
                  {decodedToken.payload.exp && (
                    <div className="flex items-center space-x-2">
                      <Clock className="h-3 w-3 text-orange-500" />
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {isTokenExpired() ? "Expired" : `Expires in ${getTimeUntilExpiry()}`}
                      </span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {decodedToken.payload.sub && (
                    <div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">Subject</span>
                      <div className="text-sm font-mono truncate">{decodedToken.payload.sub}</div>
                    </div>
                  )}
                  {decodedToken.payload.role && (
                    <div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">Role</span>
                      <Badge variant="secondary" className="text-xs">
                        {decodedToken.payload.role}
                      </Badge>
                    </div>
                  )}
                  {decodedToken.payload.iss && (
                    <div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">Issuer</span>
                      <div className="text-sm font-mono">{decodedToken.payload.iss}</div>
                    </div>
                  )}
                  {decodedToken.header.alg && (
                    <div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">Algorithm</span>
                      <div className="text-sm font-mono">{decodedToken.header.alg}</div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
