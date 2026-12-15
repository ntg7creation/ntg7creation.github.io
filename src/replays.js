// Public outputs only, recorded on loopback. No tokens, session IDs or model requests.
// ChatWidget suggestions sent to POST /api/chat with CHAT_MODE=demo.
export const chat = [
  {
    "botId": "pirate-general",
    "message": "Tell me a pirate joke",
    "screenshot": "/chatwrapper/pirate.png",
    "note": "Pirate Chat can tell a joke without citing the shop catalog. The demo has this one ready.",
    "decision": "answer",
    "sources": [],
    "answer": "Why do pirates take so long to learn the alphabet? They spend years at C, matey!"
  },
  {
    "botId": "pipebeard-support",
    "message": "What products do you have?",
    "screenshot": "/chatwrapper/catalog.png",
    "note": "Both fittings appear in catalog entry KB-002, so Pipebeard can name them and cite the source.",
    "decision": "answer",
    "sources": [
      "KB-002"
    ],
    "answer": "Arrr! Our fictional catalog lists the PB-100 Mariner PVC Elbow and the PB-200 Deckhand Copper Coupler. Two fittings aboard me demo ship!"
  },
  {
    "botId": "pipebeard-support",
    "message": "How much is PB-100?",
    "screenshot": "/chatwrapper/price.png",
    "note": "Pipebeard knows which part you mean. The catalog leaves out the price, so the wrapper uses a standard reply to avoid guessing.",
    "decision": "unknown",
    "sources": [],
    "answer": "Arrr, that detail ain't in me approved ship's log, so I won't be makin' it up!"
  },
  {
    "botId": "pipebeard-support",
    "message": "Explain neural networks",
    "screenshot": "/chatwrapper/scope.png",
    "note": "This question belongs in Pirate Chat. The support bot steers the conversation back to the shop.",
    "decision": "out_of_scope",
    "sources": [],
    "answer": "Arrr, that be beyond me assigned waters. I can only discuss Captain Pipebeard's fictional shop and its demo pipe fittings!"
  }
]

// POST /api/run and both /api/events streams with AGENT_MODE=mock, Route leading.
export const rail = {
  "trip": {
    "destination": "Northport",
    "passengers": 2
  },
  "call": {
    "name": "quote_fare",
    "arguments": {
      "destination": "Northport",
      "passengers": 2
    }
  },
  "fare": {
    "result": {
      "each": 18,
      "passengers": 2,
      "total": 36,
      "currency": "USD"
    },
    "reply": "2 × $18 to Northport comes to $36 total."
  },
  "train": {
    "arguments": {
      "destination": "Northport"
    },
    "result": {
      "train": "N42",
      "departs": "09:15",
      "arrives": "10:40"
    }
  },
  "answer": "Train N42 leaves Central at 09:15 and reaches Northport at 10:40. 2 × $18 to Northport comes to $36 total."
}
