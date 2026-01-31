# SplitEase

A modern expense splitting application built with Next.js, TypeScript, and Tailwind CSS.

## Features

- 👥 **Add Friends** - Build your expense group
- 💳 **Log Payments** - Record who paid and how much
- 🔀 **Flexible Splitting** - Split among everyone or select specific people
- 📊 **Settlement Calculator** - See who owes whom with minimal transactions
- 💾 **Local Storage** - Data persists in your browser

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/
│   ├── layout.tsx      # Root layout
│   ├── page.tsx        # Main application
│   └── globals.css     # Global styles
├── components/ui/      # UI components
│   ├── button.tsx
│   ├── card.tsx
│   ├── checkbox.tsx
│   ├── input.tsx
│   ├── label.tsx
│   └── select.tsx
└── lib/
    └── utils.ts        # Utility functions
```

## Tech Stack

- **Next.js 14** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Radix UI** - Accessible components
- **Lucide React** - Icons

## License

MIT
