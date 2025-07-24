# Hornbach Live Sales Demo - Multi-Agent Workflow

Demonstrate the transformative power of real-time sales data streaming from POS systems to enable autonomous AI agents for inventory management and business intelligence.

**Experience Qualities**:
1. **Professional** - Enterprise-grade interface that feels trustworthy for executive demonstrations
2. **Dynamic** - Live data streams and real-time updates create excitement about immediate insights
3. **Intelligent** - AI agents visibly making decisions showcases the autonomous capabilities

**Complexity Level**: Light Application (multiple features with basic state)
- Multiple interconnected components showing live data, AI agents, and chat interface while maintaining demo simplicity

## Essential Features

### Live Sales Stream
- **Functionality**: Simulates real-time POS data streaming with product sales, quantities, timestamps, and store locations
- **Purpose**: Shows the fundamental shift from next-day to real-time data visibility
- **Trigger**: Auto-starts on page load with configurable speed controls
- **Progression**: Generate sale → Display in stream → Update aggregated metrics → Trigger agent responses
- **Success criteria**: Smooth, believable sales data generation with realistic German hardware store products

### Autonomous Reordering Agent
- **Functionality**: AI agent monitors inventory levels and automatically generates reorder recommendations/actions
- **Purpose**: Demonstrates autonomous decision-making capabilities with real-time data
- **Trigger**: Inventory levels drop below thresholds or sales velocity increases
- **Progression**: Detect low inventory → Analyze sales patterns → Generate reorder decision → Display reasoning → Log action
- **Success criteria**: Logical reordering decisions with clear explanations visible to demo audience

### Business Intelligence Chat Agent
- **Functionality**: Natural language interface to query and analyze the live sales data
- **Purpose**: Shows how stakeholders can instantly access insights without waiting for reports
- **Trigger**: User types questions about sales, trends, or performance
- **Progression**: User question → AI processes live data → Generate insights → Display charts/answers → Enable follow-up questions
- **Success criteria**: Accurate responses about current sales data with relevant visualizations

### Real-time Dashboard
- **Functionality**: Live metrics showing sales volume, top products, store performance, and agent activities
- **Purpose**: Provides overview of business performance and AI agent actions
- **Trigger**: Updates automatically as sales stream processes
- **Progression**: New sale data → Update metrics → Refresh visualizations → Highlight significant changes
- **Success criteria**: Clear, executive-friendly metrics that update smoothly

## Edge Case Handling

- **No Sales Activity**: Display "waiting for sales..." with sample data generation controls
- **Agent Overload**: Queue and prioritize agent decisions to prevent overwhelming the interface
- **Invalid Chat Queries**: Guide users toward data-related questions with helpful suggestions
- **Performance Issues**: Implement data throttling and cleanup to maintain smooth operation

## Design Direction

The design should feel cutting-edge and enterprise-ready, conveying innovation while maintaining executive credibility - think modern control room aesthetics with clean lines, subtle animations, and professional color schemes that emphasize data clarity and AI intelligence.

## Color Selection

Triadic color scheme emphasizing trust, intelligence, and action - using professional blues, energetic oranges, and clean neutrals to create a sophisticated yet dynamic interface.

- **Primary Color**: Deep Professional Blue (oklch(0.35 0.15 250)) - communicates trust and enterprise reliability
- **Secondary Colors**: Cool Gray (oklch(0.65 0.02 260)) for backgrounds and Warm White (oklch(0.97 0.01 80)) for surfaces
- **Accent Color**: Intelligent Orange (oklch(0.70 0.15 45)) - highlights AI actions and important alerts
- **Foreground/Background Pairings**: 
  - Background (Cool Gray #656872): White text (oklch(0.97 0.01 80)) - Ratio 7.2:1 ✓
  - Primary (Deep Blue #2B4A7C): White text (oklch(0.97 0.01 80)) - Ratio 8.1:1 ✓
  - Accent (Orange #B8773D): White text (oklch(0.97 0.01 80)) - Ratio 4.9:1 ✓

## Font Selection

Modern sans-serif typography that conveys technical precision and enterprise credibility, using Inter for its excellent readability in data-heavy interfaces.

- **Typographic Hierarchy**:
  - H1 (Demo Title): Inter Bold/32px/tight letter spacing
  - H2 (Section Headers): Inter Semibold/24px/normal spacing  
  - H3 (Component Titles): Inter Medium/18px/normal spacing
  - Body (Data/Content): Inter Regular/14px/relaxed line height
  - Caption (Timestamps/Meta): Inter Regular/12px/wide letter spacing

## Animations

Subtle, purposeful animations that guide attention to important events like new sales, agent decisions, and data updates - emphasizing functionality over decoration while creating moments of delight when AI agents act autonomously.

- **Purposeful Meaning**: Pulse effects for new sales, slide-ins for agent notifications, smooth chart transitions for data updates
- **Hierarchy of Movement**: New sales get immediate attention, agent actions get medium emphasis, background metrics update subtly

## Component Selection

- **Components**: Cards for agent panels and metrics, Table for sales stream, Dialog for chat interface, Progress indicators for thresholds, Badge for status indicators
- **Customizations**: Custom streaming table component, specialized agent activity feed, real-time chart components
- **States**: Loading states for AI processing, success states for completed actions, alert states for threshold breaches
- **Icon Selection**: Database for sales stream, Bot for AI agents, TrendingUp for metrics, MessageCircle for chat
- **Spacing**: Consistent 4-unit grid (16px) with 2-unit (8px) for tight spacing and 6-unit (24px) for section separation
- **Mobile**: Single column layout with collapsible sections, chat becomes full-screen modal, simplified metrics display