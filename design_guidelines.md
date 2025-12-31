# Design Guidelines: Excel File Converter Application

## Design Approach
**Design System**: Material Design 3 (Material-UI v5)
**Rationale**: Utility-focused productivity tool requiring clear information hierarchy, reliable patterns, and cross-device consistency. Material Design's established component library perfectly suits file processing workflows.

## Layout System

**Spacing Units**: Use Material-UI spacing scale consistently
- Primary rhythm: `spacing(2, 3, 4, 6, 8)` → 16px, 24px, 32px, 48px, 64px
- Component padding: `spacing(3)` (24px)
- Section spacing: `spacing(6)` (48px)
- Micro spacing: `spacing(1, 2)` for tight layouts

**Container Structure**:
- Max-width: 900px for primary content area
- Centered layout with responsive padding (24px mobile, 48px desktop)
- Single-column focus maintaining clear task flow

## Typography

**Font Family**: Roboto (Material-UI default), with Noto Sans KR for Korean text optimization

**Hierarchy**:
- Page title: h4 variant (34px), medium weight
- Section headers: h6 variant (20px), medium weight
- Body text: body1 (16px), regular weight
- Helper text: body2 (14px), regular weight
- Button labels: button variant (14px), medium weight, uppercase

## Component Library

### Upload Area
- Large dropzone card (min-height: 300px)
- Dashed border with 2px stroke when empty
- Solid border with primary color on drag-over
- Icon: CloudUpload (48px) centered
- Supporting text: "드래그 앤 드롭 또는 클릭하여 파일 선택"

### File Display Card
- Compact list item showing filename with InsertDriveFile icon
- Remove button (IconButton) aligned right
- File size display in caption text
- Success/error states with appropriate colors

### Action Buttons
- Primary: "변환하기" (contained variant, full-width on mobile)
- Secondary: "새로고침" (outlined variant)
- Button height: 48px for touch targets
- Minimum width: 120px desktop, full-width mobile

### Progress Indicator
- Linear progress bar (indeterminate) during processing
- Positioned below action buttons
- Status text showing current operation

### Snackbar Notifications
- Success: CheckCircle icon, 6-second duration
- Error: Error icon, persistent until dismissed
- Position: bottom-center mobile, bottom-left desktop

## Responsive Behavior

**Mobile (< 600px)**:
- Single column layout
- Full-width buttons stacked vertically with 16px gap
- Dropzone height: 240px
- Reduced padding to spacing(3)

**Desktop (≥ 600px)**:
- Dropzone height: 320px
- Buttons in horizontal row with 16px gap
- Action buttons right-aligned

## Visual Treatment

**Surface Elevation**:
- Main container: elevation 1 (subtle shadow)
- Upload dropzone: elevation 0 (outlined)
- Active dropzone: elevation 2

**Corner Radius**: 
- Cards: 8px (Material Design standard)
- Buttons: 4px
- Inputs: 4px

## Interaction States

**Upload Dropzone**:
- Default: Outlined, neutral background
- Hover: Slight background tint
- Drag-over: Primary color border, elevated surface
- Disabled: Reduced opacity (0.6)

**Buttons**:
- Material-UI default states (ripple effect)
- Loading state: Show CircularProgress inside button

## Information Architecture

**Page Flow** (top to bottom):
1. Page header with title and subtitle
2. Upload section (dropzone + file list)
3. Action buttons row
4. Progress indicator (when active)
5. Optional: Help text or instructions section

**Empty State**: Friendly message encouraging first upload
**Error State**: Clear error messages with suggested fixes
**Success State**: Confirmation with download prompt

## Accessibility
- ARIA labels for all interactive elements
- Keyboard navigation support (Tab, Enter, Escape)
- Screen reader announcements for status changes
- Minimum touch target: 48x48px
- Color contrast ratio: 4.5:1 minimum

## Critical Implementation Notes
- No hero images needed for this utility application
- Focus on clean, distraction-free interface
- Prioritize loading states and error handling visibility
- Maintain Material Design's standard component behavior
- Korean text should render clearly in both headings and body copy