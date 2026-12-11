# UAE VAT Invoice Generator

A simple web app that helps small UAE businesses create VAT-compliant tax invoices, with the right fields, correct 5% VAT maths and a clean PDF.

## The problem

Many small shops, freelancers and startups in the UAE still make invoices in Word or Excel. It is easy to miss something the law requires: the words "Tax Invoice", the supplier's TRN, a sequential invoice number, or the VAT amount shown in AED. The 5% VAT maths also goes wrong when discounts or several line items are involved.

These mistakes are expensive. Article 59 of the UAE VAT Executive Regulation lists 12 required fields for a full tax invoice (5 for a simplified one), and an invoice must be issued within 14 days of the supply. A non-compliant invoice can lead to a fine of AED 1,000, up to AED 55,000 per audit.

It also matters now: the UAE's mandatory e-invoicing programme starts its first phase on 1 January 2027, so businesses need clean, complete invoice data.

## What it does

- Create a **full** or **simplified** UAE tax invoice
- Check that every required field is filled in, and that a TRN has a valid 15-digit format
- Calculate 5% VAT per line item and the totals in AED
- Number invoices automatically and in sequence
- Download the invoice as a PDF

## What it doesn't do (yet)

- It is **not** an accredited e-invoicing service provider and does not submit invoices to the government
- No user accounts or login
- No Arabic version yet
- This is a learning and portfolio project, not tax advice

## Who it's for

Small VAT-registered businesses and freelancers in the UAE who want a quick way to produce correct tax invoices without buying full accounting software.

## Tech stack (planned)

- **Frontend:** React
- **Backend:** Node.js + Express
- **Database:** MongoDB
- **PDF:** a PDF generation library (to be decided in the design phase)

## Sources

- [UAE: Phased implementation of e-invoicing beginning 1 January 2027 (KPMG)](https://kpmg.com/us/en/taxnewsflash/news/2026/07/tnf-uae-phased-implementation-of-e-invoicing-beginning-january-1-2027.html)
- [UAE tax invoice requirements, Article 59 (Meydan Free Zone)](https://www.meydanfz.ae/blog/uae-tax-invoice-requirements)
- [UAE sets new rules and deadlines for digital invoices (Gulf News)](https://gulfnews.com/business/markets/uae-sets-new-rules-deadlines-for-businesses-on-using-digital-invoices-1.500287249)

## Status

🚧 In progress: ships 19 Dec 2026

## Author

Sebin Mathew · [GitHub](https://github.com/lofy-lv) · [LinkedIn](https://www.linkedin.com/in/sebin-mathew-pm)

