import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Play, Copy, CheckCircle, AlertCircle } from "lucide-react";

interface EndpointTesterProps {
  activeEndpoint: string;
}

export function EndpointTester({ activeEndpoint }: EndpointTesterProps) {
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [response, setResponse] = useState<any>(null);
  const { toast } = useToast();

  const endpoints = {
    health: {
      method: "GET",
      path: "/health",
      description: "Service health check endpoint",
      fields: [],
    },
    jwks: {
      method: "GET", 
      path: "/.well-known/jwks.json",
      description: "JSON Web Key Set for token verification",
      fields: [],
    },
    register: {
      method: "POST",
      path: "/auth/register",
      description: "Register a new user account",
      fields: [
        { name: "name", type: "text", required: true, placeholder: "John Doe" },
        { name: "email", type: "email", required: true, placeholder: "john@example.com" },
        { name: "password", type: "password", required: true, placeholder: "••••••••" },
        { name: "phone", type: "tel", required: false, placeholder: "+1 (555) 123-4567" },
        { name: "role", type: "select", required: false, options: ["tenant", "admin", "manager"], defaultValue: "tenant" },
      ],
    },
    login: {
      method: "POST",
      path: "/auth/login",
      description: "Authenticate user and receive JWT tokens",
      fields: [
        { name: "email", type: "email", required: true, placeholder: "john@example.com" },
        { name: "password", type: "password", required: true, placeholder: "••••••••" },
      ],
    },
    refresh: {
      method: "POST",
      path: "/auth/refresh",
      description: "Refresh access token using refresh token",
      fields: [
        { name: "refreshToken", type: "textarea", required: true, placeholder: "Enter refresh token..." },
      ],
    },
    introspect: {
      method: "POST",
      path: "/auth/introspect",
      description: "Validate and inspect JWT token",
      fields: [
        { name: "token", type: "textarea", required: true, placeholder: "Enter JWT token..." },
      ],
    },
  };

  const testMutation = useMutation({
    mutationFn: async (data: { endpoint: string; body?: any }) => {
      const endpoint = endpoints[data.endpoint as keyof typeof endpoints];
      const url = endpoint.path;
      
      if (endpoint.method === "GET") {
        const res = await fetch(url);
        return res.json();
      } else {
        const res = await apiRequest(endpoint.method, url, data.body);
        return res.json();
      }
    },
    onSuccess: (data) => {
      setResponse(data);
      toast({
        title: "Request Successful",
        description: "The API request completed successfully.",
      });
    },
    onError: (error: any) => {
      setResponse({ error: error.message });
      toast({
        title: "Request Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const endpoint = endpoints[activeEndpoint as keyof typeof endpoints];
    
    if (endpoint.method === "GET") {
      testMutation.mutate({ endpoint: activeEndpoint });
    } else {
      testMutation.mutate({ endpoint: activeEndpoint, body: formData });
    }
  };

  const handleFieldChange = (name: string, value: any) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const copyResponse = () => {
    navigator.clipboard.writeText(JSON.stringify(response, null, 2));
    toast({
      title: "Copied to clipboard",
      description: "Response has been copied to your clipboard.",
    });
  };

  const currentEndpoint = endpoints[activeEndpoint as keyof typeof endpoints];

  if (!currentEndpoint) {
    return <div>Endpoint not found</div>;
  }

  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return "text-green-600 dark:text-green-400";
    if (status >= 400 && status < 500) return "text-orange-600 dark:text-orange-400";
    if (status >= 500) return "text-red-600 dark:text-red-400";
    return "text-gray-600 dark:text-gray-400";
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Badge variant={currentEndpoint.method === "GET" ? "secondary" : "destructive"}>
              {currentEndpoint.method}
            </Badge>
            <CardTitle className="text-lg">{currentEndpoint.path}</CardTitle>
          </div>
          <Button 
            onClick={handleSubmit}
            disabled={testMutation.isPending}
            className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            {testMutation.isPending ? (
              <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2" />
            ) : (
              <Play className="h-4 w-4 mr-2" />
            )}
            Try it out
          </Button>
        </div>
        <p className="text-gray-600 dark:text-gray-400">{currentEndpoint.description}</p>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="request" className="space-y-6">
          <TabsList>
            <TabsTrigger value="request">Request</TabsTrigger>
            <TabsTrigger value="response">Response</TabsTrigger>
          </TabsList>

          <TabsContent value="request">
            <form onSubmit={handleSubmit} className="space-y-4">
              {currentEndpoint.fields.map((field) => (
                <div key={field.name} className="space-y-2">
                  <Label htmlFor={field.name}>
                    {field.name.charAt(0).toUpperCase() + field.name.slice(1)}
                    {field.required && <span className="text-red-500 ml-1">*</span>}
                  </Label>
                  
                  {field.type === "select" ? (
                    <Select 
                      value={formData[field.name] || field.defaultValue || ""}
                      onValueChange={(value) => handleFieldChange(field.name, value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={`Select ${field.name}`} />
                      </SelectTrigger>
                      <SelectContent>
                        {field.options?.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : field.type === "textarea" ? (
                    <Textarea
                      id={field.name}
                      placeholder={field.placeholder}
                      value={formData[field.name] || ""}
                      onChange={(e) => handleFieldChange(field.name, e.target.value)}
                      className="font-mono text-sm"
                      rows={4}
                    />
                  ) : (
                    <Input
                      id={field.name}
                      type={field.type}
                      placeholder={field.placeholder}
                      value={formData[field.name] || ""}
                      onChange={(e) => handleFieldChange(field.name, e.target.value)}
                      required={field.required}
                    />
                  )}
                </div>
              ))}
            </form>
          </TabsContent>

          <TabsContent value="response">
            <div className="space-y-4">
              {response && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {response.error ? (
                      <AlertCircle className="h-4 w-4 text-red-500" />
                    ) : (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    )}
                    <span className="text-sm font-medium">
                      {response.error ? "Error" : "Success"}
                    </span>
                  </div>
                  <Button variant="outline" size="sm" onClick={copyResponse}>
                    <Copy className="h-4 w-4 mr-2" />
                    Copy
                  </Button>
                </div>
              )}
              
              <div className="bg-gray-900 dark:bg-gray-800 rounded-lg p-4">
                <pre className="text-green-400 dark:text-green-300 font-mono text-sm overflow-x-auto">
                  <code>
                    {response ? JSON.stringify(response, null, 2) : "No response yet. Click 'Try it out' to test the endpoint."}
                  </code>
                </pre>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
