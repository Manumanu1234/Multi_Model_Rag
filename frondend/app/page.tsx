"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Upload, ImageIcon, LogOut, Loader2, CheckCircle, AlertCircle, Sparkles, Brain, Camera } from "lucide-react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import axios from "axios"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { toast } from "sonner"
type Props = {
  finalSummary: string
}

export default function MainPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [humanMessage, setHumanMessage] = useState<string | null>(null)
  const [humanInput, setHumanInput] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [finalSummary, setFinalSummary] = useState<string | null>(null)
  const [step, setStep] = useState<"upload" | "confirm" | "result">("upload")
  const router = useRouter()

  useEffect(() => {
    const loggedIn = localStorage.getItem("isLoggedIn")
    if (!loggedIn) {
      router.push("/login")
    } else {
      setIsLoggedIn(true)
    }
  }, [router])

  const handleLogout = () => {
    localStorage.removeItem("isLoggedIn")
    router.push("/login")
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && (file.type === "image/jpeg" || file.type === "image/png" || file.type === "image/jpg")) {
      setUploadedFile(file)
      const url = URL.createObjectURL(file)
      setPreviewUrl(url)
    }
  }

  const handleStartAnalysis = async () => {
    if (!uploadedFile) return

    setIsUploading(true)

    try {
      const formData = new FormData()
      formData.append("file", uploadedFile)

      // Call your FastAPI backend
      const response = await axios.post("http://localhost:8000/start", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      })

      if (response.data.status === "success") {
        setHumanMessage(response.data.human_message)
        setStep("confirm")
      } else {
        toast.error("Failed to analyze image. Please try again.")
        console.error("API error:", response.data.message)
      }
    } catch (error) {
      toast.error("Upload failed. Please check your connection and try again.")
      console.error("Upload failed:", error)
    } finally {
      setIsUploading(false)
    }
  }

  const handleHumanConfirmation = async () => {
    if (!humanInput.trim()) return

    setIsProcessing(true)

    try {
      // Call FastAPI backend /human-loop
      const response = await axios.post("http://localhost:8000/human-loop", {
        human_data: humanInput,
      })

      if (response.data.status === "success") {
        setFinalSummary(response.data.final_answer)
        setStep("result")
      } else {
        toast.error("Failed to process response. Please try again.")
        console.error("API error:", response.data.message)
      }
    } catch (error) {
      toast.error("Processing failed. Please check your connection and try again.")
      console.error("Processing failed:", error)
    } finally {
      setIsProcessing(false)
    }
  }

  const resetProcess = () => {
    setUploadedFile(null)
    setPreviewUrl(null)
    setHumanMessage(null)
    setHumanInput("")
    setFinalSummary(null)
    setStep("upload")
  }

  if (!isLoggedIn) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/20 rounded-xl blur-md"></div>
              <div className="relative p-3 bg-primary rounded-xl shadow-lg">
                <Brain className="h-6 w-6 text-primary-foreground" />
              </div>
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground flex items-center space-x-2">
                <span>AI Student Identifier</span>
                <Sparkles className="h-4 w-4 text-primary" />
              </h1>
              <p className="text-sm text-muted-foreground">Advanced Multimodal Analysis System</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="border-border/50 bg-background/50 hover:bg-muted/50 transition-all duration-200"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-12 max-w-5xl">
        <div className="space-y-12">
          {/* Progress Indicator */}
          <div className="flex items-center justify-center">
            <div className="flex items-center space-x-8">
              <div
                className={`flex items-center space-x-3 transition-all duration-300 ${
                  step === "upload"
                    ? "text-primary scale-105"
                    : step === "confirm" || step === "result"
                      ? "text-muted-foreground"
                      : "text-muted-foreground"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all duration-300 ${
                    step === "upload"
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <Camera className="h-5 w-5" />
                </div>
                <span className="text-sm font-medium">Upload</span>
              </div>

              <div className="w-12 h-px bg-gradient-to-r from-border to-transparent"></div>

              <div
                className={`flex items-center space-x-3 transition-all duration-300 ${
                  step === "confirm"
                    ? "text-primary scale-105"
                    : step === "result"
                      ? "text-muted-foreground"
                      : "text-muted-foreground"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all duration-300 ${
                    step === "confirm"
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                      : step === "result"
                        ? "bg-muted text-muted-foreground"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  <AlertCircle className="h-5 w-5" />
                </div>
                <span className="text-sm font-medium">Confirm</span>
              </div>

              <div className="w-12 h-px bg-gradient-to-r from-border to-transparent"></div>

              <div
                className={`flex items-center space-x-3 transition-all duration-300 ${
                  step === "result" ? "text-primary scale-105" : "text-muted-foreground"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all duration-300 ${
                    step === "result"
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <Sparkles className="h-5 w-5" />
                </div>
                <span className="text-sm font-medium">Result</span>
              </div>
            </div>
          </div>

          {/* Upload Section */}
          {step === "upload" && (
            <Card className="border-border/50 shadow-2xl backdrop-blur-sm bg-card/95">
              <CardHeader className="text-center pb-8">
                <CardTitle className="text-3xl font-bold text-foreground flex items-center justify-center space-x-3">
                  <Camera className="h-8 w-8 text-primary" />
                  <span>Upload Student Image</span>
                </CardTitle>
                <CardDescription className="text-lg text-muted-foreground text-balance leading-relaxed max-w-2xl mx-auto">
                  Upload a high-quality student photograph to generate an AI-powered profile with comprehensive analysis
                  and insights
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-8">
                {!uploadedFile ? (
                  <div className="border-2 border-dashed border-border/50 rounded-2xl p-12 text-center hover:border-primary/50 transition-all duration-300 bg-gradient-to-br from-muted/20 to-transparent">
                    <div className="space-y-6">
                      <div className="flex justify-center">
                        <div className="relative">
                          <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl"></div>
                          <div className="relative p-6 bg-muted rounded-full">
                            <Upload className="h-12 w-12 text-muted-foreground" />
                          </div>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <h3 className="text-xl font-semibold text-foreground">Choose an image to upload</h3>
                        <p className="text-muted-foreground">Supports JPG, JPEG, and PNG files up to 10MB</p>
                      </div>
                      <Label htmlFor="file-upload" className="cursor-pointer">
                        <Button
                          variant="outline"
                          size="lg"
                          className="border-2 border-border/50 bg-background/50 hover:bg-muted/50 transition-all duration-200 shadow-lg hover:shadow-xl"
                          asChild
                        >
                          <span>
                            <ImageIcon className="h-5 w-5 mr-3" />
                            Select Image
                          </span>
                        </Button>
                      </Label>
                      <Input
                        id="file-upload"
                        type="file"
                        accept="image/jpeg,image/jpg,image/png"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="flex justify-center">
                      <div className="relative group">
                        <div className="absolute inset-0 bg-primary/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-300"></div>
                        <div className="relative">
                          <Image
                            src={previewUrl! || "/placeholder.svg"}
                            alt="Uploaded student image"
                            width={300}
                            height={300}
                            className="rounded-2xl object-cover border-2 border-border/50 shadow-2xl"
                          />
                          <Badge className="absolute -top-3 -right-3 bg-primary text-primary-foreground shadow-lg">
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Ready for Analysis
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="text-center space-y-2">
                      <p className="text-lg font-medium text-foreground">{uploadedFile.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB • {uploadedFile.type}
                      </p>
                    </div>
                    <div className="flex justify-center space-x-4">
                      <Button
                        variant="outline"
                        size="lg"
                        onClick={resetProcess}
                        className="border-border/50 bg-background/50 hover:bg-muted/50"
                      >
                        Change Image
                      </Button>
                      <Button
                        size="lg"
                        onClick={handleStartAnalysis}
                        disabled={isUploading}
                        className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg hover:shadow-xl transition-all duration-200"
                      >
                        {isUploading ? (
                          <>
                            <Loader2 className="h-5 w-5 mr-3 animate-spin" />
                            Analyzing Image...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-5 w-5 mr-3" />
                            Start AI Analysis
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Confirmation Section */}
          {step === "confirm" && humanMessage && (
            <Card className="border-border/50 shadow-2xl backdrop-blur-sm bg-card/95">
              <CardHeader>
                <CardTitle className="flex items-center space-x-3 text-2xl">
                  <AlertCircle className="h-6 w-6 text-primary" />
                  <span>AI Confirmation Required</span>
                </CardTitle>
                <CardDescription className="text-base text-muted-foreground">
                  Please confirm the AI's observation to proceed with the detailed analysis
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-8">
                <div className="p-6 bg-gradient-to-r from-muted/50 to-muted/30 rounded-xl border border-border/50">
                  <p className="text-foreground font-medium text-lg leading-relaxed">{humanMessage}</p>
                </div>

                <div className="space-y-4">
                  <Label htmlFor="human-input" className="text-base font-medium">
                    Your Response
                  </Label>
                  <Input
                    id="human-input"
                    placeholder="Enter 'Yes' or 'No'"
                    value={humanInput}
                    onChange={(e) => setHumanInput(e.target.value)}
                    className="h-12 bg-input/50 border-border/50 focus:border-primary/50 transition-colors text-base"
                  />
                </div>

                <div className="flex justify-center space-x-4">
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={resetProcess}
                    className="border-border/50 bg-background/50 hover:bg-muted/50"
                  >
                    Start Over
                  </Button>
                  <Button
                    size="lg"
                    onClick={handleHumanConfirmation}
                    disabled={
                      !humanInput.trim() || isProcessing || !["yes", "no"].includes(humanInput.toLowerCase().trim())
                    }
                    className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg hover:shadow-xl transition-all duration-200"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="h-5 w-5 mr-3 animate-spin" />
                        Processing Response...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-5 w-5 mr-3" />
                        Submit Response
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Results Section */}
          {step === "result" && finalSummary && (
            <Card className="border-border/50 shadow-2xl backdrop-blur-sm bg-card/95">
              <CardHeader>
                <CardTitle className="flex items-center space-x-3 text-2xl">
                  <CheckCircle className="h-6 w-6 text-primary" />
                  <span>Student Profile Analysis</span>
                </CardTitle>
                <CardDescription className="text-base text-muted-foreground">
                  Comprehensive AI-generated profile based on multimodal analysis
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-8">
                <div className="prose prose-lg max-w-none">
                  <div className="p-8 bg-gradient-to-br from-muted/30 to-muted/10 rounded-xl border border-border/50">
                    <div className="whitespace-pre-line text-foreground leading-relaxed text-base">
                          <div className="prose prose-slate max-w-none text-foreground">
                            <ReactMarkdown remarkPlugins={[remarkGfm as any]}>
                              {finalSummary || ""}
                            </ReactMarkdown>
                          </div>
                      </div>
                  </div>
                </div>

                <div className="flex justify-center">
                  <Button
                    size="lg"
                    onClick={resetProcess}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg hover:shadow-xl transition-all duration-200"
                  >
                    <Camera className="h-5 w-5 mr-3" />
                    Analyze Another Image
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  )
}
