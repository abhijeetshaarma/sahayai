UPDATE scheme_rules
SET rule = '{
  "all": [
    {"field": "residence_type", "op": "eq", "value": "urban"},
    {"field": "owns_pucca_house", "op": "eq", "value": false},
    {"field": "annual_income", "op": "lte", "value": 600000},
    {"field": "occupation", "op": "ne", "value": "farmer"}
  ]
}'::jsonb,
    version = version + 1
WHERE scheme_id = (SELECT id FROM schemes WHERE slug = 'pmay-urban');

UPDATE scheme_rules
SET rule = '{
  "all": [
    {"field": "residence_type", "op": "eq", "value": "rural"},
    {"field": "owns_pucca_house", "op": "eq", "value": false},
    {"field": "annual_income", "op": "lte", "value": 180000},
    {"field": "land_acres", "op": "lte", "value": 2.5}
  ]
}'::jsonb,
    version = version + 1
WHERE scheme_id = (SELECT id FROM schemes WHERE slug = 'pmay-gramin');
