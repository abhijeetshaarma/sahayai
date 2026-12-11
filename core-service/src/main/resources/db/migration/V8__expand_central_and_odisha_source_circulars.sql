-- Backfill source_circular metadata across flagship Central and Odisha schemes
UPDATE schemes SET source_circular = 'DoA&FW PM-KISAN Operational Guidelines (Rev. 2025)' WHERE slug = 'pm-kisan' AND (source_circular IS NULL OR source_circular = '');
UPDATE schemes SET source_circular = 'MoMSME PM Vishwakarma Operational Guidelines 2023-28' WHERE slug = 'pm-vishwakarma' AND (source_circular IS NULL OR source_circular = '');
UPDATE schemes SET source_circular = 'MoHUA PM SVANidhi Street Vendor Micro-Credit Guidelines' WHERE slug = 'pm-svanidhi' AND (source_circular IS NULL OR source_circular = '');
UPDATE schemes SET source_circular = 'DFS PMMY Tarun-Plus Rs. 20L Limit Circular 2024-25' WHERE slug = 'pm-mudra' AND (source_circular IS NULL OR source_circular = '');
UPDATE schemes SET source_circular = 'PFRDA APY Income Tax Payer Exclusion & Norms Circular' WHERE slug = 'atal-pension-yojana' AND (source_circular IS NULL OR source_circular = '');
UPDATE schemes SET source_circular = 'Govt. of Odisha WCD SUBHADRA SOP & DBT Notification 2024' WHERE slug = 'subhadra-yojana-odisha' AND (source_circular IS NULL OR source_circular = '');
UPDATE schemes SET source_circular = 'Govt. of Odisha H&FW NIRAMAYA Free Medicine & Diagnostics Policy' WHERE slug = 'niramaya-odisha' AND (source_circular IS NULL OR source_circular = '');
