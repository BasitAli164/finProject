  "use client"

  import type React from "react"

  import { useState } from "react"
  import Link from "next/link"
  import { useRouter } from "next/navigation"
  import { Button } from "@/components/ui/button"
  import { Input } from "@/components/ui/input"
  import { Label } from "@/components/ui/label"
  import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
  import { Checkbox } from "@/components/ui/checkbox"
  import api from "@/lib/axios"
  import { useUser } from "@/contexts/user-context"
  import { reconnectSocket } from "@/lib/socket"

  export function LoginForm() {
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState("")
    const router = useRouter()
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const { setUser } = useUser();

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      setIsLoading(true)
      setError("")
      try {
        const res = await api.post("api/auth/login", { email, password })
        console.log(res.data)
        // Store token (adjust as per your backend response)
        if (res.data && res.data.token) {
          localStorage.setItem("token", res.data.token)
          document.cookie = `token=${res.data.token}; path=/;`
          if (res.data.user) {
            setUser(res.data.user);
          }
          reconnectSocket();
            router.push("/accounts")
          
        } else {
          setError("Invalid response from server." + res)
        }
      } catch (err: any) {
        console.log(err)
        setError(err?.response?.data?.message || "Login failed. Please check your credentials.")
      } finally {
        setIsLoading(false)
      }
    }

    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-muted/40">
        <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 text-lg font-semibold">
          {/* <HotelLogo className="h-6 w-6" /> */}
          <span>Finance Software</span>
        </Link>

        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center">Login</CardTitle>
            <CardDescription className="text-center">Enter your credentials to access your account</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="text-red-600 text-sm mb-2" role="alert" aria-live="assertive">{error}</div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="name@example.com" required value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link href="/forgot-password" className="text-sm text-primary hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <Input id="password" type="password" required value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox id="remember" />
                <Label htmlFor="remember" className="text-sm font-normal">
                  Remember me
                </Label>
              </div>
              <Button type="submit" className="w-full" disabled={isLoading} aria-busy={isLoading}>
                {isLoading ? "Logging in..." : "Login"}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <div className="text-center text-sm">
              Don't have an account?{" "}
              <Link href="/onboard" className="text-primary hover:underline">
                Sign up
              </Link>
            </div>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Button variant="outline" className="w-full">
                Google
              </Button>
              <Button variant="outline" className="w-full">
                Microsoft
              </Button>
            </div>
          </CardFooter>
        </Card>
      </div>
    )
  }
