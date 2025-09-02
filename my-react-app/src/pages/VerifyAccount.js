import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import axios from 'axios';

export default function VerifyAccount(){
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");
    const email = searchParams.get("email")

    const [status, setStatus] = useState("Verifying...");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [expired, setExpired] = useState(false);
    
    const verifyAccount = async ()=>{
            if(!token || !email){
            setStatus("❌ No token or email provided.");
            setLoading(false);
            setError(true);
            setExpired(false);
            return;
            }
            try{
                setLoading(true);
                setError(false);
                setExpired(false);
                setStatus("Verifying...");

                const verifyEndpoint = "http://localhost:3000/api/auth/verify";
                const res = await axios.get(verifyEndpoint, {params:{token:token, email:email}});
                setStatus("✅ Account verified successfully! You can now log in.");

            }catch(err){
                if(err.response?.data?.reason === "expired"){
                   setStatus("⚠️ Verification link has expired.");
                   setExpired(true);
                }else{
                    setStatus("❌ Verification failed. Invalid link.");
                }
                setError(true);
            }finally{
                setLoading(false);
            }
        };

      const resendToken = async () => {
    try {
      setLoading(true);
      setStatus("⏳ Sending new verification email...");

      await axios.post("http://localhost:3000/api/auth/resend-verification", { email });

      setStatus("✅ A new verification email has been sent. Please check your inbox.");
      setExpired(false);
      setError(false);
    } catch (err) {
      setStatus("❌ Failed to resend verification email. Try again.");
    } finally {
      setLoading(false);
    }
  };

    useEffect(()=>{
        verifyAccount();
    },[token]);


 return (
    <div style={{ padding: "20px", textAlign: "center" }}>
      <h2>Account Verification</h2>
      <p>{status}</p>

      {loading && <p>⏳ Please wait...</p>}

      {error && !expired && !loading && (
        <button onClick={verifyAccount} style={buttonStyle}>
          Try Again
        </button>
      )}

      {expired && !loading && (
        <div style={{ marginTop: "15px" }}>
          <button onClick={resendToken} style={{ ...buttonStyle, marginLeft: "10px" }}>
            Resend Verification Link
          </button>
        </div>
      )}
    </div>
  );
};

const buttonStyle = {
  padding: "10px 20px",
  backgroundColor: "#007BFF",
  color: "white",
  border: "none",
  borderRadius: "5px",
  cursor: "pointer",
};