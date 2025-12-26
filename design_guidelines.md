# WhatsApp Bot Management Panel - Design Guidelines

## Design Approach

**Selected Approach:** Material Design System (Utility-Focused)

This is a data-dense administrative dashboard requiring clear status indicators, efficient workflows, and robust data management. Material Design provides the necessary visual feedback systems and component patterns for monitoring, data input, and real-time status updates.

**Key Principles:**
- Information clarity over visual flair
- Real-time status visibility
- Efficient data entry and management workflows
- Clear error states and actionable feedback

## Typography System

**Font Family:** Roboto (via Google Fonts CDN)

**Hierarchy:**
- Page Titles: text-3xl font-medium
- Section Headers: text-xl font-medium  
- Subsection/Card Headers: text-lg font-medium
- Body Text: text-base font-normal
- Status Indicators/Labels: text-sm font-medium uppercase tracking-wide
- Data/Metrics: text-2xl font-semibold (for key numbers)
- Helper Text/Timestamps: text-xs

## Layout System

**Spacing Units:** Tailwind units of 2, 4, 6, and 8 (p-4, m-6, gap-8, etc.)

**Grid Structure:**
- Sidebar Navigation: Fixed 256px width (w-64)
- Main Content Area: Flexible with max-w-7xl container
- Dashboard Cards: Grid layout grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6
- Form Layouts: Single column max-w-2xl for focused data entry

## Core Components

### 1. Dashboard Layout
**Left Sidebar Navigation:**
- Fixed position with sections: Dashboard, Bot Status, Products, Analytics, Settings
- Active state indicators
- Collapsed mobile view with hamburger menu

**Top Bar:**
- Business logo/name (left)
- Quick status pill (bot status: Active/Idle/Error)
- Notification bell icon with badge
- User profile dropdown (right)

### 2. Bot Status Monitor (Primary View)
**Live Status Card (Prominent):**
- Large status indicator with icon (circle pulse animation for active)
- Current state text: "Replying to Customer" / "Idle" / "Error - Restart Required"
- Last activity timestamp
- Restart button (elevated, only visible on error)

**Activity Feed:**
- Scrollable list with infinite scroll
- Each entry: timestamp, customer identifier, action type, status icon
- Search/filter bar at top

**Metrics Grid (3 Cards):**
- Messages Today/Week/Month with trend indicators
- Response Time Average
- Active Conversations Count

### 3. Product Management Interface
**Header Section:**
- "Import Products" button (primary action)
- "Add Product Manually" button (secondary)
- Search bar with filters dropdown

**Import Modal:**
- File upload dropzone with supported formats listed (TXT, CSV, Excel, PDF, Word)
- Preview table showing parsed data
- Field mapping interface (drag-and-drop column assignment)
- Import/Cancel actions

**Product Table:**
- Sortable columns: Image thumbnail, Name, Category, Price, Stock Status
- Row actions: Edit (icon), Delete (icon), Quick View (icon)
- Pagination controls
- Bulk selection checkboxes

**Product Form (Add/Edit):**
- Two-column layout on desktop
- Left column: Image upload, Name, Category, Price, Stock quantity
- Right column: Description textarea, Specifications (key-value pairs with add/remove), Tags
- Save/Cancel buttons (bottom right)

### 4. Analytics Dashboard
**Report Generator Card:**
- Date range picker
- Report type: Daily/Weekly/Monthly tabs
- "Generate Report" button
- Last generated timestamp
- "Send to Admins" toggle

**Charts Section (2-column grid):**
- Sales trends line chart
- Popular products bar chart
- Customer inquiry categories pie chart
- Response time metrics

### 5. Settings Panel
**Configuration Tabs:**
- Bot Settings: Language support toggles, AI model parameters
- Notifications: Admin phone numbers input (Pakistani format), error alerts toggle
- Business Info: Name, contact, operating hours
- Stock Orders: Toggle for "Allow out-of-stock ordering"

## Status Indicators & Feedback

**Bot Status Pills:**
- Active: Check icon + text
- Idle: Minus icon + text  
- Error: Alert triangle icon + text
- Elevated cards with appropriate icons

**Toast Notifications:**
- Success: Top-right, auto-dismiss 4s
- Error: Top-right, manual dismiss
- Info: Bottom-right, auto-dismiss 6s

**Loading States:**
- Skeleton screens for data tables
- Spinner overlays for form submissions
- Progress bars for file imports

## Data Visualization

**Tables:**
- Sticky headers on scroll
- Zebra striping for row distinction
- Hover states for interactivity
- Responsive: cards on mobile, table on desktop

**Forms:**
- Consistent spacing between fields (space-y-4)
- Labels above inputs
- Helper text below inputs (text-sm)
- Validation errors inline with icons

## Mobile Responsiveness

- Sidebar collapses to hamburger menu
- Metrics cards stack vertically
- Tables convert to card views
- Forms maintain single column
- Bottom navigation bar for primary actions

## Icons

**Library:** Material Icons (via CDN)

**Common Icons:**
- Dashboard: dashboard, analytics, settings
- Bot Status: check_circle, error, remove_circle
- Actions: edit, delete, visibility, add, upload
- Navigation: menu, close, arrow_back

## Images

No hero images required. Product images only:
- Product thumbnails: 80x80px in tables
- Product detail view: 400x400px main image
- Upload placeholder: dashed border box with upload icon

This admin panel prioritizes functional clarity, real-time monitoring, and efficient data management workflows appropriate for a business operations tool.