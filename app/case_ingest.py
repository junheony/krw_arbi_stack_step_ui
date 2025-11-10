import re,yaml

def parse_case(title,content):
  sym=None
  m=re.search(r"\(([A-Z0-9]{2,12})\)",content or '')
  if m: sym=m.group(1)
  route='CEX_TO_CEX'
  return {'title':title,'symbol':sym,'route_suggestion':route}

def apply_to_configs(parsed,pipeline_path='config/pipeline.yaml',settings_path='config/settings.yaml'):
  p=yaml.safe_load(open(pipeline_path))
  if parsed.get('symbol'): p['symbol']=parsed['symbol']
  if parsed.get('route_suggestion'): p['route']=parsed['route_suggestion']
  yaml.safe_dump(p, open(pipeline_path,'w'))
  try:
    s=yaml.safe_load(open(settings_path))
  except Exception:
    s={'dry_run':True,'general':{'market':f"KRW-{p.get('symbol','XXXX')}"}}
  yaml.safe_dump(s, open(settings_path,'w'))
  return p,s
