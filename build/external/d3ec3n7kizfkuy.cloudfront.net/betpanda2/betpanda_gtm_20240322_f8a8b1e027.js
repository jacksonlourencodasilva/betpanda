(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-NXTTGHP8');

(function(){
    window.addEventListener("message", (event) => {
        if(event.origin && event.data && event.data.type) {
            var data = { ... event.data, event : event.data.type}; 
            if(event.data.type == "LOGIN") {
                dataLayer.push(data);
            } else if(event.data.type == "REGISTER") {
                dataLayer.push(data);
            } else if(event.data.type == "DEPOSIT") {
                dataLayer.push(data);
            } else if(event.data.type == "WITHDRAW_REQUESTED") {
                dataLayer.push(data);
            } else if(event.data.type == "WITHDRAW_APPROVED") {
                dataLayer.push(data);
            }
        }
    }, false);
  })();