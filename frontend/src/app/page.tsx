"use client";

import React, { useState } from "react";
import { 
  ShieldCheck, 
  Send, 
  Cpu, 
  AlertTriangle, 
  FileText, 
  HelpCircle, 
  ChevronRight, 
  CheckCircle2, 
  Layers 
} from "lucide-react";

interface MessagePayload {
  sender: "user" | "assistant";
  content: string;
  metadata?: any;
}

export default function TechAssistApp() {
  const [messages, setMessages] = useState<MessagePayload[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [conversationId] = useState("CONV-" + Math.floor(Math.random() * 10000));
  const [activeContext, setActiveContext] = useState<any>({
    product: null,
    warranty: null,
    purchase: null,
    progress: "Product"
  });
  const [loading, setLoading] = useState(false);

  const sendMessage = async (customText?: string) => {
    const textToSend = customText || inputMessage;
    if (!textToSend.trim()) return;

    const newHistory: MessagePayload[] = [...messages, { sender: "user", content: textToSend }];
    setMessages(newHistory);
    setInputMessage("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:8000/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversation_id: conversationId,
          customer_id: "CUST-1001",
          message: textToSend
        })
      });
      const data = await res.json();
      
      setMessages([...newHistory, { sender: "assistant", content: data.answer, metadata: data }]);
      setActiveContext({
        product: data.product || activeContext.product,
        warranty: data.warranty || activeContext.warranty,
        purchase: data.purchase || activeContext.purchase,
        progress: data.progress_step || activeContext.progress
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100">
      {/* Dynamic Product Context Panel */}
      <aside className="w-80 border-r border-slate-800 bg-slate-900/50 p-6 flex flex-col justify-between hidden md:flex">
        <div>
          <div className="flex items-center gap-2 mb-8">
            <Cpu className="text-cyan-400 w-6 h-6" />
            <h1 className="font-bold text-lg tracking-wide text-white">TechAssist AI</h1>
          </div>

          <div className="space-y-6">
            <div>
              <span className="text-xs uppercase tracking-wider text-slate-400 font-medium">Product</span>
              <p className="text-sm font-semibold text-slate-200 mt-1">
                {activeContext.product ? `${activeContext.product.brand} ${activeContext.product.model}` : "Not Identified"}
              </p>
              <p className="text-xs text-slate-400">{activeContext.product?.category || "—"}</p>
            </div>

            <div>
              <span className="text-xs uppercase tracking-wider text-slate-400 font-medium">Purchase Status</span>
              <p className="text-sm font-semibold text-slate-200 mt-1">
                {activeContext.purchase ? `Order #${activeContext.purchase.order_id}` : "Unverified"}
              </p>
            </div>

            <div>
              <span className="text-xs uppercase tracking-wider text-slate-400 font-medium">Warranty</span>
              <div className="flex items-center gap-1.5 mt-1">
                {activeContext.warranty?.status === "Active" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                )}
                <p className="text-sm font-semibold text-slate-200">
                  {activeContext.warranty?.status || "Pending Verification"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Multi-step progress badges */}
        <div className="bg-slate-800/40 p-3 rounded-lg border border-slate-800 text-xs space-y-1">
          <p className="text-slate-400 font-medium mb-1.5">Progress Pipeline</p>
          <div className="flex justify-between text-slate-300">
            <span>Product</span>
            <span>Purchase</span>
            <span>Issue</span>
            <span>RAG</span>
          </div>
          <div className="w-full bg-slate-700 h-1 rounded-full overflow-hidden">
            <div 
              className="bg-cyan-400 h-full transition-all duration-300"
              style={{
                width: activeContext.progress === "Product" ? "25%" :
                       activeContext.progress === "Purchase" ? "50%" :
                       activeContext.progress === "Issue" ? "75%" : "100%"
              }}
            />
          </div>
        </div>
      </aside>

      {/* Main Conversation Canvas */}
      <main className="flex-1 flex flex-col h-full bg-slate-950">
        <header className="border-b border-slate-800 px-8 py-4 flex items-center justify-between">
          <h2 className="text-sm font-medium text-slate-300">Support Session: <span className="text-cyan-400">{conversationId}</span></h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-950/60 px-2.5 py-1 rounded-full border border-emerald-800/40">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> Agent Ready
          </span>
        </header>

        {/* Message Feed */}
        <div className="flex-1 overflow-y-auto p-8 space-y-6">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto">
              <div className="p-3 bg-cyan-950/40 rounded-2xl border border-cyan-800/40 mb-4">
                <Layers className="w-8 h-8 text-cyan-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Universal Electronics Product Support</h3>
              <p className="text-slate-400 text-sm mb-6">
                Tell us which electronic device is having an issue. We dynamically check specs, warranty, and documentation manuals.
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {["Samsung Galaxy S24", "Dell Inspiron 15", "Sony Bravia TV", "AirPods Pro"].map((device) => (
                  <button
                    key={device}
                    onClick={() => sendMessage(`My ${device} is having an issue.`)}
                    className="px-3 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg text-xs text-slate-300 transition-colors"
                  >
                    {device}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-2xl rounded-xl p-4 text-sm ${
                  m.sender === "user" 
                    ? "bg-cyan-600 text-white ml-12" 
                    : "bg-slate-900 border border-slate-800 text-slate-200 mr-12"
                }`}>
                  <div className="whitespace-pre-line">{m.content}</div>

                  {/* Sources Citation Card */}
                  {m.metadata?.sources && m.metadata.sources.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-2">
                      <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" /> Cited Sources
                      </span>
                      <div className="grid grid-cols-1 gap-2">
                        {m.metadata.sources.map((src: any, sIdx: number) => (
                          <div key={sIdx} className="bg-slate-950/60 p-2 rounded border border-slate-800/50 text-xs">
                            <span className="font-medium text-slate-300">{src.title}</span>
                            <span className="text-slate-500 ml-2">p. {src.page} ({src.section})</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Confidence Badge */}
                  {m.metadata?.confidence && (
                    <div className="mt-2 text-right">
                      <span className="text-[10px] text-slate-500">
                        System Confidence: {Math.round(m.metadata.confidence * 100)}%
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center gap-2 text-xs text-slate-400">
                <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                Searching manuals and checking warranty records...
              </div>
            </div>
          )}
        </div>

        {/* Interactive Query Input */}
        <div className="p-4 border-t border-slate-800 bg-slate-950">
          <form 
            onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
            className="flex items-center gap-3 max-w-4xl mx-auto"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Describe your device, purchase age, or issue..."
              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-cyan-500 text-slate-100 placeholder-slate-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-semibold p-3 rounded-xl transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}