import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super(NumberedCanvas, self).showPage()
        super(NumberedCanvas, self).save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        
        # Header (pages > 1)
        if self._pageNumber > 1:
            self.setFont("Helvetica-Bold", 8)
            self.setFillColor(colors.HexColor("#167C5A"))
            self.drawString(54, 750, "RESTAURANTOS — COMPLETE OPERATIONAL & MODULE ARCHITECTURE GUIDE")
            self.setFont("Helvetica", 8)
            self.setFillColor(colors.HexColor("#64748b"))
            self.drawRightString(558, 750, "LIVE SYSTEM DOCUMENTATION")
            self.setStrokeColor(colors.HexColor("#e2e8f0"))
            self.setLineWidth(0.75)
            self.line(54, 742, 558, 742)

        # Footer
        self.setStrokeColor(colors.HexColor("#e2e8f0"))
        self.setLineWidth(0.75)
        self.line(54, 45, 558, 45)
        
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748b"))
        self.drawString(54, 32, "Production URL: https://nord-restaurant-os.vercel.app | Database: Neon Lakebase Postgres")
        self.drawRightString(558, 32, f"Page {self._pageNumber} of {page_count}")
        self.restoreState()

def build_pdf(filename):
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54,
    )

    styles = getSampleStyleSheet()

    # Custom Palette
    c_primary = colors.HexColor("#167C5A")      # Emerald
    c_dark = colors.HexColor("#0f172a")         # Dark Slate
    c_gold = colors.HexColor("#b45309")         # Amber/Gold
    c_surface = colors.HexColor("#f8fafc")      # Soft bg
    c_border = colors.HexColor("#e2e8f0")       # Borderline
    c_text = colors.HexColor("#334155")         # Body text
    c_blue = colors.HexColor("#1d4ed8")         # Blue accent

    # Typography Styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=c_dark,
        spaceAfter=6,
    )

    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=12,
        leading=16,
        textColor=c_primary,
        spaceAfter=15,
    )

    h1_style = ParagraphStyle(
        'SectionH1',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=15,
        leading=18,
        textColor=c_dark,
        spaceBefore=14,
        spaceAfter=8,
        keepWithNext=True,
    )

    h2_style = ParagraphStyle(
        'SectionH2',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=14,
        textColor=c_primary,
        spaceBefore=10,
        spaceAfter=4,
        keepWithNext=True,
    )

    body_style = ParagraphStyle(
        'BodyDark',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=c_text,
        spaceAfter=6,
    )

    bullet_style = ParagraphStyle(
        'BulletCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=c_text,
        leftIndent=12,
        spaceAfter=3,
    )

    callout_style = ParagraphStyle(
        'CalloutText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#1e293b"),
    )

    table_header_style = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10,
        textColor=colors.white,
    )

    table_cell_style = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11,
        textColor=c_dark,
    )

    table_cell_bold = ParagraphStyle(
        'TableCellBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=11,
        textColor=c_dark,
    )

    table_code_style = ParagraphStyle(
        'TableCode',
        parent=styles['Normal'],
        fontName='Courier-Bold',
        fontSize=7.5,
        leading=10,
        textColor=c_primary,
    )

    story = []

    # ================= COVER / HEADER =================
    story.append(Paragraph("RestaurantOS — Complete Architecture & Operations Manual", title_style))
    story.append(Paragraph("Multi-Tenant Cloud POS, KDS Terminal, Restaurant Admin & QR Dine-In Ecosystem", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=1.5, color=c_primary, spaceBefore=0, spaceAfter=12))

    # Meta Overview Box
    meta_data = [
        [
            Paragraph("<b>Production Vercel Domain:</b>", table_cell_bold),
            Paragraph('<a href="https://nord-restaurant-os.vercel.app" color="#167C5A"><u>https://nord-restaurant-os.vercel.app</u></a>', table_cell_style),
            Paragraph("<b>Database:</b>", table_cell_bold),
            Paragraph("Neon Lakebase Postgres (AWS us-east-2)", table_cell_style),
        ],
        [
            Paragraph("<b>Local Development:</b>", table_cell_bold),
            Paragraph("http://localhost:3000", table_cell_style),
            Paragraph("<b>Target Outlet:</b>", table_cell_bold),
            Paragraph("Bella Italia Ristorante (Slug: bella-italia)", table_cell_style),
        ],
        [
            Paragraph("<b>Default Master Password:</b>", table_cell_bold),
            Paragraph("<b><font color='#b45309'>Password@123</font></b> (for all demo roles)", table_cell_style),
            Paragraph("<b>Framework:</b>", table_cell_bold),
            Paragraph("Next.js 14 App Router + Tailwind + Prisma", table_cell_style),
        ],
    ]
    t_meta = Table(meta_data, colWidths=[120, 160, 90, 134])
    t_meta.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), c_surface),
        ('BOX', (0,0), (-1,-1), 1, c_border),
        ('INNERGRID', (0,0), (-1,-1), 0.5, c_border),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 7),
        ('RIGHTPADDING', (0,0), (-1,-1), 7),
    ]))
    story.append(t_meta)
    story.append(Spacer(1, 14))

    # ================= SECTION 1: CREDENTIALS MATRIX =================
    story.append(Paragraph("1. Unified Panel Access & Credentials Directory", h1_style))
    story.append(Paragraph(
        "Each module of RestaurantOS is purpose-built for specific restaurant personnel. The unified login page "
        "automatically routes users based on their assigned role or preserves your intended destination URL.",
        body_style
    ))

    cred_headers = [
        Paragraph("Panel Name", table_header_style),
        Paragraph("Live URL Route", table_header_style),
        Paragraph("Authorized Email", table_header_style),
        Paragraph("Password", table_header_style),
        Paragraph("Assigned Role", table_header_style),
    ]

    cred_rows = [
        [
            Paragraph("<b>Restaurant Admin Portal</b>", table_cell_bold),
            Paragraph('<a href="https://nord-restaurant-os.vercel.app/admin" color="#167C5A"><u>/admin</u></a>', table_cell_style),
            Paragraph("admin@bellaitalia.com", table_code_style),
            Paragraph("Password@123", table_cell_style),
            Paragraph("RESTAURANT_ADMIN (Full control over menus, staff, tables, QR & settings)", table_cell_style),
        ],
        [
            Paragraph("<b>Cloud POS Terminal</b>", table_cell_bold),
            Paragraph('<a href="https://nord-restaurant-os.vercel.app/pos" color="#167C5A"><u>/pos</u></a>', table_cell_style),
            Paragraph("cashier@bellaitalia.com", table_code_style),
            Paragraph("Password@123", table_cell_style),
            Paragraph("CASHIER (Counter billing, table checkouts, split checks, thermal receipts)", table_cell_style),
        ],
        [
            Paragraph("<b>Kitchen Display (KDS)</b>", table_cell_bold),
            Paragraph('<a href="https://nord-restaurant-os.vercel.app/kitchen" color="#167C5A"><u>/kitchen</u></a>', table_cell_style),
            Paragraph("chef@bellaitalia.com", table_code_style),
            Paragraph("Password@123", table_cell_style),
            Paragraph("KITCHEN_STAFF (Real-time prep queue, station timers, bump actions)", table_cell_style),
        ],
        [
            Paragraph("<b>Customer QR Dine-In</b>", table_cell_bold),
            Paragraph('<a href="https://nord-restaurant-os.vercel.app/r/bella-italia/menu?table=table-01" color="#167C5A"><u>/r/[slug]/menu</u></a>', table_cell_style),
            Paragraph("<i>Public (No login needed)</i>", table_cell_style),
            Paragraph("<i>Contactless Scan</i>", table_cell_style),
            Paragraph("CUSTOMER (Table recognition, dietary filters, digital cart, instant UPI/Cash)", table_cell_style),
        ],
        [
            Paragraph("<b>Public Brand Website</b>", table_cell_bold),
            Paragraph('<a href="https://nord-restaurant-os.vercel.app/r/bella-italia" color="#167C5A"><u>/r/[slug]</u></a>', table_cell_style),
            Paragraph("<i>Public (No login needed)</i>", table_cell_style),
            Paragraph("<i>Public Showcase</i>", table_cell_style),
            Paragraph("GUEST (Chef story, operating hours status, reviews, location & menu CTA)", table_cell_style),
        ],
    ]

    t_creds = Table([cred_headers] + cred_rows, colWidths=[95, 100, 115, 75, 119])
    t_creds.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), c_dark),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, c_surface]),
        ('GRID', (0,0), (-1,-1), 0.5, c_border),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 5),
        ('RIGHTPADDING', (0,0), (-1,-1), 5),
    ]))
    story.append(t_creds)
    story.append(Spacer(1, 14))

    # ================= SECTION 2: MODULE-BY-MODULE FUNCTIONALITY =================
    story.append(Paragraph("2. Module-by-Module In-Depth Functionality Guide", h1_style))
    story.append(Paragraph(
        "RestaurantOS operates on an interconnected reactive data architecture. Every action taken in one module "
        "propagates in real-time across the POS, KDS, customer screens, and financial ledgers.",
        body_style
    ))

    # --- Module 1: Admin ---
    story.append(Paragraph("Module 1: Restaurant Admin Portal (/admin)", h2_style))
    story.append(Paragraph(
        "The administrative backbone for franchise owners, general managers, and operational directors.",
        body_style
    ))
    story.append(Paragraph("• <b>Live Operations Dashboard (/admin):</b> Real-time metric counters (Today's Gross Sales, Total Completed Orders, Active Live Tables, Low Stock Alerts). Displays active table orders with 1-click status transitions (Accept, Mark Ready, Deliver). <i>Reflects directly on POS cashier screens and customer tracking pages.</i>", bullet_style))
    story.append(Paragraph("• <b>Menu & Add-on Engine (/admin/menu):</b> Create and organize menu categories, assign items, food types (Veg, Vegan, Non-Veg), base and discounted pricing, preparation times, kitchen stations, and modifier add-on groups (e.g. Extra Burrata, Truffle Glaze). <i>Reflects immediately on the Customer Digital Menu (/r/[slug]/menu) and Cloud POS Terminal (/pos).</i>", bullet_style))
    story.append(Paragraph("• <b>AI Physical Menu Digitizer (/admin/menu/ai-import):</b> Upload photographs or PDF menus. AI extracts dishes, descriptions, and prices into structured JSON for 1-click catalog import.", bullet_style))
    story.append(Paragraph("• <b>Table & Floor Management (/admin/tables):</b> Visual floor management partitioned by sections (Indoor Dining, Open Terrace, VIP Lounge). Create tables with seat capacities and unique QR slugs. <i>Reflects in QR Standee Studio and POS table allocation.</i>", bullet_style))
    story.append(Paragraph("• <b>Contactless QR Standee Studio (/admin/qr):</b> Full-suite designer for acrylic table tent cards (4x6\"). Automatically encodes your live production URL (e.g. https://nord-restaurant-os.vercel.app/r/bella-italia/menu?table=table-01). Choose from 5 themes (Emerald Luxury, Sunset Bistro, Dark Slate, Classic Crimson, Royal Purple), configure guest Wi-Fi details, visual 4-step ordering guide, and export high-res PNG or print directly.", bullet_style))
    story.append(Paragraph("• <b>Inventory & Ingredient Tracking (/admin/inventory):</b> Track raw ingredients (San Marzano Tomatoes, Mozzarella, Olive Oil) with automated stock deduction on order fulfillment.", bullet_style))
    story.append(Paragraph("• <b>Identity & Branding Settings (/admin/settings):</b> Customize Restaurant Name, Tagline, About Story, Logo URL (with 1-click presets), Cover Banner, Brand Colors, GST rates (CGST/SGST), and operating hours. <i>Reflects instantly across the customer menu header, receipts, and QR tent cards.</i>", bullet_style))
    story.append(Spacer(1, 8))

    # --- Module 2: POS Terminal ---
    story.append(Paragraph("Module 2: Cloud POS Billing Terminal (/pos)", h2_style))
    story.append(Paragraph(
        "Designed for rapid counter operations, drive-thru, and server-assisted table billing.",
        body_style
    ))
    story.append(Paragraph("• <b>High-Speed Touch Order Grid:</b> Filter items by category tab, search dishes, and configure complex add-ons in 2 taps.", bullet_style))
    story.append(Paragraph("• <b>Table & Dine-In Linking:</b> Link orders to specific tables or ring up instant takeaway/counter orders.", bullet_style))
    story.append(Paragraph("• <b>Multi-Tender Payments:</b> Accept Cash with quick tender calculators, dynamic UPI QR generation, Card, or Online payments.", bullet_style))
    story.append(Paragraph("• <b>Thermal Receipts:</b> Generates ESC/POS standard 80mm or 58mm thermal receipts with GST breakdowns and custom footer notes.", bullet_style))
    story.append(Paragraph("• <b>Where It Reflects:</b> Submitting an order immediately routes tickets to the Kitchen Display (KDS) stations, deducts inventory, and updates the Admin live dashboard.", bullet_style))
    story.append(Spacer(1, 8))

    # --- Module 3: KDS ---
    story.append(Paragraph("Module 3: Kitchen Display System (/kitchen)", h2_style))
    story.append(Paragraph(
        "The digital command center for executive chefs and station line cooks.",
        body_style
    ))
    story.append(Paragraph("• <b>Station-Wise Routing:</b> Separate queues for Pizza Station, Pasta Station, Grill, and Bar/Beverages.", bullet_style))
    story.append(Paragraph("• <b>Live Prep Timers:</b> Dynamic color indicators (Green: On Schedule, Amber: Warning, Red: Overdue >15 mins).", bullet_style))
    story.append(Paragraph("• <b>1-Click Bump Bar:</b> Chef taps 'Start Cooking' -> 'Mark Ready' -> 'Served'.", bullet_style))
    story.append(Paragraph("• <b>Where It Reflects:</b> Status changes notify POS servers and update the customer's live tracking screen in real-time.", bullet_style))
    story.append(Spacer(1, 8))

    # --- Module 4: Customer Menu ---
    story.append(Paragraph("Module 4: Customer QR Dine-In Portal (/r/[slug]/menu)", h2_style))
    story.append(Paragraph(
        "Zero-app-install contactless dining experience accessible via standard smartphone cameras.",
        body_style
    ))
    story.append(Paragraph("• <b>Auto-Table Identification:</b> Scanning table QR embeds table slug (e.g. ?table=table-01), pinning all orders to that physical seat.", bullet_style))
    story.append(Paragraph("• <b>Dietary Filtering & Search:</b> Filter by Veg, Vegan, or Non-Veg dishes with high-resolution imagery.", bullet_style))
    story.append(Paragraph("• <b>Modifier Customization:</b> Select toppings, crust types, and dietary notes with real-time price recalculation.", bullet_style))
    story.append(Paragraph("• <b>Digital Cart & Checkout:</b> Instant order submission with Razorpay UPI/Card checkout or Pay-at-Counter option.", bullet_style))
    story.append(Paragraph("• <b>Where It Reflects:</b> Customer orders instantly appear on the Kitchen KDS screen and the POS counter display.", bullet_style))
    story.append(Spacer(1, 12))

    # ================= SECTION 3: REAL-TIME DATA FLOW =================
    story.append(Paragraph("3. End-to-End Operational Lifecycle Workflow", h1_style))
    story.append(Paragraph(
        "How a single guest interaction connects every module across the RestaurantOS platform:",
        body_style
    ))

    flow_headers = [
        Paragraph("Step & Actor", table_header_style),
        Paragraph("Action Taken", table_header_style),
        Paragraph("Where It Reflects (Real-Time Propagation)", table_header_style),
    ]

    flow_rows = [
        [
            Paragraph("<b>1. Guest Arrives</b><br/>Customer", table_cell_bold),
            Paragraph("Scans QR Standee on Table 01 with phone camera.", table_cell_style),
            Paragraph("Opens <b>/r/bella-italia/menu?table=table-01</b> with restaurant logo, tagline, and live dish catalog.", table_cell_style),
        ],
        [
            Paragraph("<b>2. Guest Orders</b><br/>Customer", table_cell_bold),
            Paragraph("Selects Wood-Fired Margherita with Extra Burrata and places order.", table_cell_style),
            Paragraph("Order is saved to Neon DB. Ticket immediately pops up on <b>KDS (/kitchen)</b> and flashes on <b>Admin Dashboard (/admin)</b>.", table_cell_style),
        ],
        [
            Paragraph("<b>3. Chef Cooks</b><br/>Kitchen Chef", table_cell_bold),
            Paragraph("Chef taps 'Start Cooking' on KDS station terminal.", table_cell_style),
            Paragraph("Status changes to <b>PREPARING</b>. Customer live tracker displays cooking animation.", table_cell_style),
        ],
        [
            Paragraph("<b>4. Order Ready</b><br/>Kitchen Chef", table_cell_bold),
            Paragraph("Chef marks dish as 'Ready for Pickup'.", table_cell_style),
            Paragraph("Ticket glows emerald on <b>KDS</b>. POS Cashier screen and Admin Dashboard alert runner for table delivery.", table_cell_style),
        ],
        [
            Paragraph("<b>5. Billing & Close</b><br/>POS Cashier", table_cell_bold),
            Paragraph("Cashier pulls up Table 01 on POS terminal, collects UPI/Cash, and prints 80mm GST receipt.", table_cell_style),
            Paragraph("Order marked <b>PAID/DELIVERED</b>. Table status becomes Available. Daily sales and inventory deduct in real-time.", table_cell_style),
        ],
        [
            Paragraph("<b>6. Owner Audit</b><br/>Restaurant Admin", table_cell_bold),
            Paragraph("Admin reviews daily revenue graph, top-selling dishes, and low-stock alerts.", table_cell_style),
            Paragraph("Admin updates pricing or brand tagline in <b>/admin/settings</b>; changes reflect immediately on QR menu.", table_cell_style),
        ],
    ]

    t_flow = Table([flow_headers] + flow_rows, colWidths=[100, 185, 219])
    t_flow.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), c_primary),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, c_surface]),
        ('GRID', (0,0), (-1,-1), 0.5, c_border),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 5),
        ('RIGHTPADDING', (0,0), (-1,-1), 5),
    ]))
    story.append(t_flow)
    story.append(Spacer(1, 14))

    # ================= SECTION 4: TECHNICAL ARCHITECTURE =================
    story.append(Paragraph("4. Technical Environment & Database Architecture", h1_style))
    story.append(Paragraph(
        "• <b>Compute & Edge Hosting:</b> Vercel Serverless Edge deployment on project <code>restaurant-os</code>.<br/>"
        "• <b>Lakebase Postgres Database:</b> Neon branch <code>production</code> with pooled connection pooling for high-concurrency peak dining hours.<br/>"
        "• <b>Direct Unpooled Endpoint:</b> Dedicated compute endpoint for heavy transactional schema pushes and migrations.<br/>"
        "• <b>Session Governance:</b> Secure HTTP-only JWT cookies (<code>restaurantos_session</code>) with Next.js edge middleware RBAC route protection.<br/>"
        "• <b>Dynamic Revalidation:</b> All operational routes leverage <code>export const dynamic = 'force-dynamic'</code> to guarantee real-time data sync without stale caching.",
        bullet_style
    ))
    story.append(Spacer(1, 10))

    # Closing Notice
    story.append(HRFlowable(width="100%", thickness=0.75, color=c_border, spaceBefore=6, spaceAfter=8))
    story.append(Paragraph(
        "<b>RestaurantOS Documentation Notice:</b> This document serves as the complete operational specification and "
        "training manual for staff, cashiers, kitchen personnel, and system administrators. For live support or additional "
        "tenant configurations, access the Restaurant Admin settings portal.",
        callout_style
    ))

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"PDF successfully built: {filename}")

if __name__ == '__main__':
    output_pdf = sys.argv[1] if len(sys.argv) > 1 else "RestaurantOS_Complete_Documentation.pdf"
    build_pdf(output_pdf)
