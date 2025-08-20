import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react'; // Updated import

const App = () => {
  // State for user input JWTs
  const [inputInvoiceJwt, setInputInvoiceJwt] = useState('');
  const [inputQrCodeJwt, setInputQrCodeJwt] = useState('');
  // State for decoded data and UI status
  const [invoiceData, setInvoiceData] = useState(null);
  const [qrCodeData, setQrCodeData] = useState(null);
  const [copiedMessage, setCopiedMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Helper function to decode JWT payload
  const decodeJwt = (token) => {
    if (!token) return null;
    try {
      const parts = token.split('.');
      if (parts.length !== 3) throw new Error('Invalid JWT: Must have three parts (Header.Payload.Signature)');
      
      const base64Url = parts[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const binaryString = atob(base64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      let decodedString = new TextDecoder().decode(bytes);
      decodedString = decodedString.replace(/[\x00-\x1F\x7F-\x9F]+/g, ''); // Remove control characters
      const payload = JSON.parse(decodedString);
      return payload.data ? JSON.parse(payload.data) : payload;
    } catch (e) {
      console.error('Failed to decode JWT:', e.message);
      return null;
    }
  };

  // Handle form submission to decode JWTs
  const handleDecode = (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setInvoiceData(null);
    setQrCodeData(null);

    if (!inputInvoiceJwt && !inputQrCodeJwt) {
      setError('Please provide at least one JWT to decode.');
      setLoading(false);
      return;
    }

    let newError = '';
    const invoiceResult = inputInvoiceJwt ? decodeJwt(inputInvoiceJwt) : null;
    const qrCodeResult = inputQrCodeJwt ? decodeJwt(inputQrCodeJwt) : null;

    if (inputInvoiceJwt && !invoiceResult) {
      newError += 'Failed to decode Signed Invoice JWT. Please verify the token format.';
    }
    if (inputQrCodeJwt && !qrCodeResult) {
      newError += (newError ? ' ' : '') + 'Failed to decode QR Code JWT. Please verify the token format.';
    }

    setInvoiceData(invoiceResult);
    setQrCodeData(qrCodeResult);
    setError(newError);
    setLoading(false);
  };

  // Copy text to clipboard
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
      .then(() => {
        setCopiedMessage('Copied to clipboard!');
        setTimeout(() => setCopiedMessage(''), 2000);
      })
      .catch((err) => console.error('Failed to copy:', err));
  };

  return (
    <div className="bg-gray-50 min-h-screen py-10 px-4 md:px-8 font-sans text-gray-800">
      <div className="max-w-7xl mx-auto">
        {/* Main Title */}
        <div className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-blue-900 leading-tight tracking-tight">
            E-Invoice Decoder & Viewer
          </h1>
          <p className="mt-3 text-lg text-gray-600 max-w-2xl mx-auto">
            Paste your Signed Invoice and QR Code JWTs to decode and view the data.
          </p>
        </div>

        {/* JWT Input Form */}
        <div className="bg-white rounded-xl shadow-2xl p-6 mb-8">
          <h2 className="text-2xl font-bold mb-4 text-blue-800">Enter JWTs</h2>
          <form onSubmit={handleDecode} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Signed Invoice JWT</label>
              <textarea
                className="mt-1 w-full p-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                rows="4"
                value={inputInvoiceJwt}
                onChange={(e) => setInputInvoiceJwt(e.target.value)}
                placeholder="Paste your Signed Invoice JWT here"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Signed QR Code JWT</label>
              <textarea
                className="mt-1 w-full p-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                rows="4"
                value={inputQrCodeJwt}
                onChange={(e) => setInputQrCodeJwt(e.target.value)}
                placeholder="Paste your Signed QR Code JWT here"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-lg transition duration-200 disabled:opacity-50"
              disabled={loading || (!inputInvoiceJwt && !inputQrCodeJwt)}
            >
              {loading ? 'Decoding...' : 'Decode JWTs'}
            </button>
          </form>
          {error && <p className="mt-4 text-red-600 text-sm">{error}</p>}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center text-lg text-gray-600 py-10">
            Decoding JWTs...
          </div>
        )}

        {/* Decoded Data Display */}
        {!loading && (invoiceData || qrCodeData) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Signed Invoice Section */}
            {invoiceData && (
              <div className="bg-white rounded-xl shadow-2xl overflow-hidden p-6 sm:p-8 transform transition-transform hover:scale-[1.01]">
                <h2 className="text-3xl font-bold mb-4 text-blue-800 border-b-2 border-blue-200 pb-2">Signed Invoice Data</h2>
                <div className="space-y-6">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold text-blue-700">Document Details</h3>
                    <p className="text-sm mt-1"><span className="font-medium">Invoice No:</span> {invoiceData.DocDtls?.No || 'N/A'}</p>
                    <p className="text-sm"><span className="font-medium">Invoice Date:</span> {invoiceData.DocDtls?.Dt || 'N/A'}</p>
                    <p className="text-sm"><span className="font-medium">Invoice Type:</span> {invoiceData.DocDtls?.Typ || 'N/A'}</p>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold text-green-700">Parties</h3>
                    <div className="flex flex-col sm:flex-row justify-between mt-2">
                      <div className="w-full sm:w-1/2 pr-2">
                        <p className="text-sm font-medium text-gray-500">Seller</p>
                        <p className="text-sm"><span className="font-medium">Name:</span> {invoiceData.SellerDtls?.LglNm || 'N/A'}</p>
                        <p className="text-sm"><span className="font-medium">GSTIN:</span> {invoiceData.SellerDtls?.Gstin || 'N/A'}</p>
                        <p className="text-sm"><span className="font-medium">Phone:</span> {invoiceData.SellerDtls?.Ph || 'N/A'}</p>
                      </div>
                      <div className="w-full sm:w-1/2 pl-2 mt-4 sm:mt-0 border-t sm:border-t-0 sm:border-l border-gray-200 pt-4 sm:pt-0">
                        <p className="text-sm font-medium text-gray-500">Buyer</p>
                        <p className="text-sm"><span className="font-medium">Name:</span> {invoiceData.BuyerDtls?.LglNm || 'N/A'}</p>
                        <p className="text-sm"><span className="font-medium">GSTIN:</span> {invoiceData.BuyerDtls?.Gstin || 'N/A'}</p>
                        <p className="text-sm"><span className="font-medium">Phone:</span> {invoiceData.BuyerDtls?.Ph || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-yellow-50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold text-yellow-700">Items</h3>
                    <div className="space-y-4 mt-2">
                      {invoiceData.ItemList?.map((item, index) => (
                        <div key={index} className="border-b last:border-b-0 pb-2">
                          <p className="text-sm font-medium text-gray-700">{item.PrdDesc || 'N/A'}</p>
                          <p className="text-xs text-gray-500"><span className="font-medium">HSN:</span> {item.HsnCd || 'N/A'} | <span className="font-medium">Qty:</span> {item.Qty || 'N/A'} {item.Unit || ''}</p>
                          <p className="text-xs text-gray-500"><span className="font-medium">Price:</span> ₹{(item.UnitPrice || 0).toFixed(2)} | <span className="font-medium">Total:</span> ₹{(item.TotAmt || 0).toFixed(2)}</p>
                        </div>
                      )) || <p className="text-sm text-gray-500">No items available</p>}
                    </div>
                  </div>
                  <div className="bg-red-50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold text-red-700">Summary</h3>
                    <p className="text-sm"><span className="font-medium">Taxable Value:</span> ₹{(invoiceData.ValDtls?.AssVal || 0).toFixed(2)}</p>
                    <p className="text-sm"><span className="font-medium">Total IGST:</span> ₹{(invoiceData.ValDtls?.IgstVal || 0).toFixed(2)}</p>
                    <p className="text-sm"><span className="font-medium">Total Invoice Value:</span> ₹{(invoiceData.ValDtls?.TotInvVal || 0).toFixed(2)}</p>
                  </div>
                  <div className="mt-6">
                    <h3 className="text-xl font-semibold mb-2 text-gray-700">Raw JSON Payload</h3>
                    <pre className="bg-gray-100 p-4 rounded-lg text-xs md:text-sm overflow-auto max-h-96 whitespace-pre-wrap font-mono">
                      {JSON.stringify(invoiceData, null, 2)}
                    </pre>
                    <button
                      onClick={() => copyToClipboard(JSON.stringify(invoiceData, null, 2))}
                      className="mt-4 w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-lg transition duration-200"
                    >
                      Copy to Clipboard
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Signed QR Code Section */}
            {qrCodeData && (
              <div className="bg-white rounded-xl shadow-2xl overflow-hidden p-6 sm:p-8 transform transition-transform hover:scale-[1.01]">
                <h2 className="text-3xl font-bold mb-4 text-emerald-800 border-b-2 border-emerald-200 pb-2">Signed QR Code Data</h2>
                <div className="space-y-6">
                  <div className="bg-emerald-50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold text-emerald-700">Summary</h3>
                    <p className="text-sm mt-1"><span className="font-medium">Seller GSTIN:</span> {qrCodeData.SellerGstin || 'N/A'}</p>
                    <p className="text-sm"><span className="font-medium">Buyer GSTIN:</span> {qrCodeData.BuyerGstin || 'N/A'}</p>
                    <p className="text-sm"><span className="font-medium">Invoice No:</span> {qrCodeData.DocNo || 'N/A'}</p>
                    <p className="text-sm"><span className="font-medium">Invoice Date:</span> {qrCodeData.DocDt || 'N/A'}</p>
                    <p className="text-sm"><span className="font-medium">Total Invoice Value:</span> ₹{(qrCodeData.TotInvVal || 0).toFixed(2)}</p>
                  </div>
                  {/* QR Code Display */}
                  <div className="bg-gray-100 p-4 rounded-lg text-center">
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">Generated QR Code</h3>
                    <QRCodeSVG
                      value={inputQrCodeJwt} // Use the raw JWT to generate the QR code
                      size={256} // Size of the QR code in pixels
                      level="H" // Error correction level (H is high)
                      includeMargin={true}
                      className="mx-auto"
                    />
                    <p className="text-sm text-gray-500 mt-2">Scan this QR code to verify the data.</p>
                  </div>
                  <div className="mt-6">
                    <h3 className="text-xl font-semibold mb-2 text-gray-700">Raw JSON Payload</h3>
                    <pre className="bg-gray-100 p-4 rounded-lg text-xs md:text-sm overflow-auto max-h-96 whitespace-pre-wrap font-mono">
                      {JSON.stringify(qrCodeData, null, 2)}
                    </pre>
                    <button
                      onClick={() => copyToClipboard(JSON.stringify(qrCodeData, null, 2))}
                      className="mt-4 w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2 px-4 rounded-lg transition duration-200"
                    >
                      Copy to Clipboard
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Copied Message */}
        {copiedMessage && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-gray-900 text-white px-4 py-2 rounded-lg shadow-lg transition-opacity duration-300">
            {copiedMessage}
          </div>
        )}
      </div>
    </div>
  );
};

export default App;