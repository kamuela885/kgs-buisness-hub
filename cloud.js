import {initializeApp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {getAuth,signInWithEmailAndPassword,signOut,onAuthStateChanged,inMemoryPersistence,setPersistence} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {getFirestore,doc,getDoc,runTransaction,serverTimestamp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const app=initializeApp({apiKey:"AIzaSyC3ZbCLuXPTNvz8dgkT5LjhHLXCidtnDHQ",authDomain:"kgs-business-hub.firebaseapp.com",projectId:"kgs-business-hub",storageBucket:"kgs-business-hub.firebasestorage.app",messagingSenderId:"575217511679",appId:"1:575217511679:web:3d55e7d01459e458c9f0ca"});
const auth=getAuth(app), store=getFirestore(app);
const el=id=>document.getElementById(id);
const gate=el("cloudGate"), status=el("cloudStatus");
let revision=0,ready=false,busy=false;
function show(msg){status.textContent=msg}
function lock(){ready=false;gate.hidden=false;el("workspace").hidden=true;el("logout").hidden=true}
function unlock(){ready=true;gate.hidden=true;el("workspace").hidden=false;el("logout").hidden=false}
lock();
await setPersistence(auth,inMemoryPersistence);
onAuthStateChanged(auth,async user=>{
 lock();window.kgsCloud.reset();revision=0;
 if(!user){show("Sign in with your Firebase account.");return}
 show("Loading private workspace…");
 try{const snap=await getDoc(doc(store,"users",user.uid,"workspace","main"));if(auth.currentUser?.uid!==user.uid)return;revision=snap.exists()?snap.data().revision:0;if(snap.exists())window.kgsCloud.load(snap.data().data);unlock();el("syncStatus").textContent="Cloud workspace loaded";}catch(e){show("Unable to load workspace. Check Firestore setup and rules: "+e.code);await signOut(auth)}
});
el("loginForm").onsubmit=async e=>{e.preventDefault();show("Signing in…");try{await signInWithEmailAndPassword(auth,el("loginEmail").value,el("loginPassword").value);el("loginPassword").value=""}catch(e){show("Sign-in failed: "+e.code)}};
el("logout").onclick=async()=>{if(busy){alert("A cloud save is in progress.");return}if(!confirm("Sign out? Unsaved changes will be lost."))return;lock();window.kgsCloud.reset();await signOut(auth)};
el("syncNow").onclick=async()=>{if(!ready||busy||!auth.currentUser)return;busy=true;el("syncNow").disabled=true;el("syncStatus").textContent="Saving…";const uid=auth.currentUser.uid,ref=doc(store,"users",uid,"workspace","main"),data=window.kgsCloud.snapshot(),expected=revision;try{await runTransaction(store,async tx=>{const snap=await tx.get(ref);if((snap.exists()?snap.data().revision:0)!==expected)throw Error("Another device changed this workspace. Export your current records before signing out and reloading.");tx.set(ref,{data,revision:expected+1,updatedAt:serverTimestamp()})});revision=expected+1;el("syncStatus").textContent="Saved to cloud — "+new Date().toLocaleTimeString()}catch(e){el("syncStatus").textContent="Not saved: "+e.message}finally{busy=false;el("syncNow").disabled=false}};
