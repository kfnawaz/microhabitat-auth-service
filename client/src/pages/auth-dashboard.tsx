import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EndpointTester } from "@/components/endpoint-tester";
import { JWTDecoder } from "@/components/jwt-decoder";
import { UserManagement } from "@/components/user-management";
import { Shield, Server, Database, Users, Key, FileText, Settings, CheckCircle } from "lucide-react";

export default function AuthDashboard() {
  const [activeEndpoint, setActiveEndpoint] = useState("health");

  const endpoints = [
    { id: "health", name: "GET /health", method: "GET", color: "bg-green-500", status: "success" },
    { id: "jwks", name: "GET /.well-known/jwks.json", method: "GET", color: "bg-blue-500", status: "info" },
    { id: "register", name: "POST /auth/register", method: "POST", color: "bg-orange-500", status: "warning" },
    { id: "login", name: "POST /auth/login", method: "POST", color: "bg-orange-500", status: "warning" },
    { id: "refresh", name: "POST /auth/refresh", method: "POST", color: "bg-orange-500", status: "warning" },
    { id: "introspect", name: "POST /auth/introspect", method: "POST", color: "bg-orange-500", status: "warning" },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Shield className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Auth Service</h1>
                  <p className="text-xs text-gray-500 dark:text-gray-400">API Documentation & Testing</p>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 bg-green-50 dark:bg-green-900/20 px-3 py-1 rounded-full">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm text-green-600 dark:text-green-400 font-medium">Service Online</span>
              </div>
              <Button variant="ghost" size="sm">
                <Settings className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle className="text-lg">API Endpoints</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {endpoints.map((endpoint) => (
                  <button
                    key={endpoint.id}
                    onClick={() => setActiveEndpoint(endpoint.id)}
                    className={`w-full flex items-center space-x-2 p-2 text-sm rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                      activeEndpoint === endpoint.id ? "bg-gray-100 dark:bg-gray-700" : ""
                    }`}
                  >
                    <span className={`w-2 h-2 ${endpoint.color} rounded-full`}></span>
                    <span className="text-left">{endpoint.name}</span>
                  </button>
                ))}
                
                <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <h4 className="font-medium text-gray-900 dark:text-white mb-3">Quick Tools</h4>
                  <div className="space-y-2">
                    <Button variant="ghost" className="w-full justify-start text-sm" size="sm">
                      <Key className="h-4 w-4 mr-2" />
                      JWT Decoder
                    </Button>
                    <Button variant="ghost" className="w-full justify-start text-sm" size="sm">
                      <Users className="h-4 w-4 mr-2" />
                      User Manager
                    </Button>
                    <Button variant="ghost" className="w-full justify-start text-sm" size="sm">
                      <Database className="h-4 w-4 mr-2" />
                      Schema Viewer
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-8">
            {/* Service Overview */}
            <Card>
              <CardContent className="p-8">
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Authentication Service</h2>
                    <p className="text-gray-600 dark:text-gray-400">JWT-based authentication service for the Microliving ecosystem</p>
                  </div>
                  <Badge variant="secondary" className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                    <FileText className="h-3 w-3 mr-1" />
                    v1.0.0
                  </Badge>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <Server className="h-4 w-4 text-blue-600" />
                      <span className="font-medium text-gray-900 dark:text-white">Base URL</span>
                    </div>
                    <code className="text-sm text-gray-600 dark:text-gray-400 font-mono">http://localhost:5000</code>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <Database className="h-4 w-4 text-green-600" />
                      <span className="font-medium text-gray-900 dark:text-white">Database</span>
                    </div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">SQLite + sql.js</span>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <Shield className="h-4 w-4 text-orange-600" />
                      <span className="font-medium text-gray-900 dark:text-white">Security</span>
                    </div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">JWT + RSA256</span>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-blue-50 to-green-50 dark:from-blue-900/20 dark:to-green-900/20 rounded-lg p-6 border border-blue-200/50 dark:border-blue-700/50">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Quick Start</h3>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">1</div>
                      <span className="text-sm text-gray-700 dark:text-gray-300">Register a new user account</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">2</div>
                      <span className="text-sm text-gray-700 dark:text-gray-300">Login to receive JWT tokens</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">3</div>
                      <span className="text-sm text-gray-700 dark:text-gray-300">Use access token for protected endpoints</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tabbed Interface */}
            <Tabs defaultValue="endpoints" className="space-y-6">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="endpoints">Endpoints</TabsTrigger>
                <TabsTrigger value="jwt-decoder">JWT Decoder</TabsTrigger>
                <TabsTrigger value="users">Users</TabsTrigger>
                <TabsTrigger value="docs">Documentation</TabsTrigger>
              </TabsList>

              <TabsContent value="endpoints">
                <EndpointTester activeEndpoint={activeEndpoint} />
              </TabsContent>

              <TabsContent value="jwt-decoder">
                <JWTDecoder />
              </TabsContent>

              <TabsContent value="users">
                <UserManagement />
              </TabsContent>

              <TabsContent value="docs">
                <Card>
                  <CardHeader>
                    <CardTitle>API Documentation</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose dark:prose-invert max-w-none">
                      <h3>Authentication Flow</h3>
                      <p>This service implements a standard JWT-based authentication flow:</p>
                      <ol>
                        <li><strong>Registration:</strong> Create a new user account with email and password</li>
                        <li><strong>Login:</strong> Authenticate with credentials to receive access and refresh tokens</li>
                        <li><strong>Authorization:</strong> Use access token in Authorization header for protected endpoints</li>
                        <li><strong>Token Refresh:</strong> Use refresh token to get new access token when expired</li>
                      </ol>
                      
                      <h3>Token Expiration</h3>
                      <ul>
                        <li>Access tokens expire in 15 minutes</li>
                        <li>Refresh tokens expire in 30 days</li>
                      </ul>

                      <h3>Error Handling</h3>
                      <p>All endpoints return appropriate HTTP status codes and error messages in JSON format.</p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-6 h-6 bg-blue-600 rounded-md flex items-center justify-center">
                  <Shield className="h-4 w-4 text-white" />
                </div>
                <span className="font-semibold text-gray-900 dark:text-white">Auth Service</span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Secure authentication service for the Microliving ecosystem.</p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-4">Documentation</h4>
              <ul className="space-y-2">
                <li><a href="#" className="text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">API Reference</a></li>
                <li><a href="#" className="text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">SDK Guide</a></li>
                <li><a href="#" className="text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">Examples</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-4">Support</h4>
              <ul className="space-y-2">
                <li><a href="#" className="text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">Contact Us</a></li>
                <li><a href="#" className="text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">GitHub Issues</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-4">Resources</h4>
              <ul className="space-y-2">
                <li><a href="#" className="text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">Best Practices</a></li>
                <li><a href="#" className="text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">Security Guide</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-700">
            <p className="text-center text-sm text-gray-500 dark:text-gray-400">© 2024 Microliving Auth Service. Built with TypeScript, Express & sql.js.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
