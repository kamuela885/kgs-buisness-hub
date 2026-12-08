import {getStorage,ref,uploadBytes,getBlob} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-storage.js";
import {initializeApp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {getAuth,signInWithEmailAndPassword,signOut,onAuthStateChanged,inMemoryPersistence,setPersistence} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {getFirestore,doc,getDoc,getDocsFromServer,collection,setDoc,runTransaction,serverTimestamp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const app=initializeApp({apiKey:"AIzaSyC3ZbCLuXPTNvz8dgkT5LjhHLXCidtnDHQ",authDomain:"kgs-business-hub.firebaseapp.com",projectId:"kgs-business-hub",storageBucket:"kgs-business-hub.firebasestorage.app",messagingSenderId:"575217511679",appId:"1:575217511679:web:3d55e7d01459e458c9f0ca"});
const auth=getAuth(app), store=getFirestore(app);
const el=id=>document.getElementById(id);
const gate=el("cloudGate"), status=el("cloudStatus");
let revision=0,ready=false,busy=false,change=0,saved=0,timer=null,failed=false;
function queue(){clearTimeout(timer);if(ready&&!failed)timer=setTimeout(()=>persist(),700)}
window.kgsMarkDirty=()=>{if(!ready)return;change++;el('syncStatus').textContent='Changes pending…';queue()};
window.addEventListener('beforeunload',e=>{if(ready&&(busy||change!==saved)){e.preventDefault();e.returnValue=''}});
function show(msg){status.textContent=msg}
function lock(){clearTimeout(timer);ready=false;gate.hidden=false;el("workspace").hidden=true;el("logout").hidden=true}
function unlock(){ready=true;gate.hidden=true;el("workspace").hidden=false;el("logout").hidden=false}
lock();
await setPersistence(auth,inMemoryPersistence);
onAuthStateChanged(auth,async user=>{
 lock();window.kgsCloud.reset();revision=0;change=0;saved=0;failed=false;
 if(!user){show("Sign in with your Firebase account.");return}
 show("Loading private workspace…");
 try{const snap=await getDoc(doc(store,"users",user.uid,"workspace","main"));if(auth.currentUser?.uid!==user.uid)return;revision=snap.exists()?snap.data().revision:0;if(snap.exists())window.kgsCloud.load(snap.data().data);unlock();el("syncStatus").textContent="Cloud workspace loaded";}catch(e){show("Unable to load workspace. Check Firestore setup and rules: "+e.code);await signOut(auth)}
});
el("loginForm").onsubmit=async e=>{e.preventDefault();show("Signing in…");try{await signInWithEmailAndPassword(auth,el("loginEmail").value,el("loginPassword").value);el("loginPassword").value=""}catch(e){show("Sign-in failed: "+e.code)}};
el("logout").onclick=async()=>{if(busy){alert("A cloud save is in progress.");return}if(change!==saved&&!confirm("Unsaved changes remain. Sign out and discard them?"))return;lock();window.kgsCloud.reset();await signOut(auth)};
el("syncNow").onclick=()=>persist(true);
async function persist(manual=false){if(!ready||busy||!auth.currentUser||(!manual&&(failed||change===saved)))return;clearTimeout(timer);const target=change;busy=true;el("syncNow").disabled=true;el("syncStatus").textContent="Saving…";const uid=auth.currentUser.uid,ref=doc(store,"users",uid,"workspace","main"),data=window.kgsCloud.snapshot(),expected=revision;try{await runTransaction(store,async tx=>{const snap=await tx.get(ref);if((snap.exists()?snap.data().revision:0)!==expected)throw Error("Another device changed this workspace. Export your current records before signing out and reloading.");tx.set(ref,{data,revision:expected+1,updatedAt:serverTimestamp()})});revision=expected+1;saved=target;failed=false;el("syncStatus").textContent=change===saved?"Saved to cloud — "+new Date().toLocaleTimeString():"More changes pending…"}catch(e){failed=true;el("syncStatus").textContent="Not saved: "+e.message+". Use Save to cloud to retry, or export a backup."}finally{busy=false;el("syncNow").disabled=false;if(change!==saved&&!failed)queue()}}

const storage=getStorage(app);
window.kgsUploadFile=async file=>{if(!ready||!auth.currentUser)throw Error("Sign in first.");if(file.size>10*1024*1024||!/^application\/pdf$|^image\/(jpeg|png|webp|heic|heif)$/.test(file.type))throw Error("Choose a supported image or PDF under 10 MB.");const uid=auth.currentUser.uid,path="users/"+uid+"/documents/"+crypto.randomUUID();await uploadBytes(ref(storage,path),file,{contentType:file.type});if(auth.currentUser?.uid!==uid)throw Error("Session changed.");return path};
window.kgsDownloadFile=async path=>{if(!ready||!auth.currentUser||!path.startsWith("users/"+auth.currentUser.uid+"/documents/"))throw Error("Access denied.");return getBlob(ref(storage,path),10*1024*1024)};

async function requireAdmin(){const u=auth.currentUser;if(!ready||!u)throw Error("Sign in first.");const a=await getDoc(doc(store,"kgsAdmin",u.uid));if(!a.exists())throw Error("Owner setup required: create your UID document in kgsAdmin using Firebase Console.");return u.uid}
window.kgsEmployees=async()=>{const owner=await requireAdmin(),snap=await getDocsFromServer(collection(store,"employees"));const rows=await Promise.all(snap.docs.map(async d=>{const [c,h]=await Promise.all([getDoc(doc(store,"employeeClocks",d.id)),getDocsFromServer(collection(store,"employeeClocks",d.id,"shifts"))]);return {uid:d.id,...d.data(),clock:c.exists()?{...c.data(),start:c.data().start.toMillis()}:null,shifts:h.docs.map(s=>({id:s.id,job:s.data().job,start:s.data().start.toMillis(),end:s.data().end.toMillis()}))}}));if(auth.currentUser?.uid!==owner)throw Error("Session changed.");return rows};
window.kgsSetEmployee=async(uid,name,active)=>{const owner=await requireAdmin();if(owner===uid)throw Error("Cannot register the owner as an employee.");if(auth.currentUser?.uid!==owner)throw Error("Session changed.");await setDoc(doc(store,"employees",uid),{name,active})};
