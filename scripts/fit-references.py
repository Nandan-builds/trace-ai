"""Offline training step. Builds a five-word retrieval index from installed BSD documentation and open texts."""
from pathlib import Path
import importlib, inspect, json,re,sysconfig
from sklearn.feature_extraction.text import TfidfVectorizer
root=Path('worker/vendor')
lib=Path(sysconfig.get_paths()['purelib'])
records=json.loads((root/'readings.json').read_text())
licenses=''
for spec,lic,title,url,packages in [
 ('scikit_learn','licenses/COPYING','scikit-learn','https://scikit-learn.org/stable/modules/generated/', 'sklearn.linear_model sklearn.tree sklearn.ensemble sklearn.cluster sklearn.svm sklearn.preprocessing sklearn.decomposition sklearn.metrics sklearn.neighbors sklearn.model_selection sklearn.feature_extraction.text sklearn.naive_bayes sklearn.neural_network sklearn.pipeline sklearn.feature_selection sklearn.manifold sklearn.mixture sklearn.datasets'),
 ('scipy','LICENSE.txt','SciPy','https://docs.scipy.org/doc/scipy/reference/generated/','scipy.stats scipy.optimize scipy.spatial.distance scipy.signal scipy.interpolate scipy.integrate scipy.linalg scipy.fft scipy.ndimage'),
 ('numpy','LICENSE.txt','NumPy','https://numpy.org/doc/stable/reference/generated/','numpy numpy.linalg numpy.fft')]:
 licensepath=next(lib.glob(spec+'-*.dist-info/'+lic))
 licenses+=title+"\n"+'\n'.join(licensepath.read_text().splitlines()[:30])+'\n\n'
 seen=set()
 for modname in packages.split():
  mod=importlib.import_module(modname)
  for key in dir(mod):
   if key.startswith('_') or key in seen: continue
   obj=getattr(mod,key)
   if not callable(obj): continue
   doc=inspect.getdoc(obj) or ''
   if 'deprecated::' in doc[:180]:continue
   chunks=re.split(r'\n[A-Za-z ]+\n---+\n',doc)
   notes=re.search(r'\nNotes\n---+\n(.+?)(?=\n[A-Za-z ]+\n---+\n|\Z)',doc,re.S)
   raw=chunks[0]+(' '+notes[1] if notes else '')
   raw=re.split(r'>>>|\.{2} (?:math|note|version|deprecated)|\n\s*:\w+:',raw)[0]
   content=' '.join(re.sub(r'(:\w+:)?' + chr(96)+'+','',raw).split())[:1050]
   if len(content)<105:continue
   if content[-1] not in '!.?':content=content[:content.rfind('.')+1]
   if len(content)<100:continue
   seen.add(key)
   records.append(dict(name=title+" · "+modname+"."+key,author=title+" developers",url=url+modname+"."+key+".html",content=content,access="Documentation excerpt"))
(root/'SOURCE-LICENSES').write_text(licenses)
# Sparse TF-IDF, indexed by the first 32 bits of a rolling key. Recheck every candidate against the source before scoring.
model=TfidfVectorizer(ngram_range=(5,5),token_pattern=r'(?u)[^\W_]+')
matrix=model.fit_transform([s['content'] for s in records]).tocsc()
index={}
for col,phrase in enumerate(model.get_feature_names_out()):
 h=0
 for c in phrase.encode('utf8'):h=(h*31+c)&0xffffffff
 for row,weight in zip(matrix.indices[matrix.indptr[col]:matrix.indptr[col+1]],matrix.data[matrix.indptr[col]:matrix.indptr[col+1]]):
  index.setdefault(str(h),[]).extend([int(row),round(float(weight),4)])
(root/'reference-model.json').write_text(json.dumps(dict(records=records,index=index),separators=(',',':')))
print(len(records),'source excerpts',len(index),'weighted five-word features')
