import { LightningElement ,api,track} from 'lwc';
//************************************ PHONE ************************************************************ */
import intlTellinputjs from '@salesforce/resourceUrl/intlTellinputjs';
import utils from '@salesforce/resourceUrl/eAppTwilioJS';
import flags from '@salesforce/resourceUrl/flags';
import intlTellinputcss from '@salesforce/resourceUrl/intlTellinputcss';
import eAppPhoneCss from '@salesforce/resourceUrl/eAppPhoneCss';
import { loadScript,loadStyle} from  'lightning/platformResourceLoader';  

export default class PhoneInput extends LightningElement {
    
    @api CountryName = '';
    @track inputElem ;
    @track iti ;
    @track inputPhone= '';
    @track phoneData;
    @track selectedCountryData;
    @track errorMessage;
    @api defaultphone ='';
    @api defaultcountrycode;
    @api defalutlength = 12;
    @track selectedphonecountryname;

    @track placeholderformat ;
    @track formatLen ; 
    @track intlTelInputUtils;  
    constructor(){
        super();
       
        //window.addEventListener("message", this.listenForMessage);//add event listener for message that we post in our recaptchaV2 static resource html file.
    }


    connectedCallback() {
        //**************************************** Inital scripts loader ******************************************************** */
        loadStyle(this, eAppPhoneCss)
         .then(() => {
              
        });
        loadStyle(this, intlTellinputcss)
         .then(() => {
            
        });
        loadScript(this, utils)
         .then(() => {
          loadScript(this, intlTellinputjs)
          .then(() => {   
               let tempdata = []; 
               this.inputElem = this.template.querySelector("[data-id=country]");  
               this.intlTelInputUtils = window.intlTelInputUtils;  
               this.phoneData  = window.intlTelInput(this.inputElem, {
                 utilsScript: utils,
                 initialCountry: this.defaultcountrycode != undefined?this.defaultcountrycode:"us",
                 preferredCountries: ['us'], 
                 separateDialCode: true,
                 nationalMode:true,
                 formatOnDisplay:true,
                 autoFormat:true,
                 geoIpLookup:"auto" 
               });
               this.phoneData.setPlaceholderNumberType("MOBILE");
               this.selectedphonecountryname = this.defaultcountrycode != undefined?this.defaultcountrycode:"us";
               if(this.selectedphonecountryname == 'us'){
                 this.inputElem.setAttribute("placeholder","201 555-0123");
                 if(this.defaultcountrycode != undefined && this.defaultphone != ''){
                   var s = (""+this.defaultphone).replace(/\D/g, '');
                   var m = s.match(/^(\d{3})(\d{3})(\d{4})$/);
                   this.defaultphone = (!m) ? null :m[1] + " " + m[2] + "-" + m[3];
                 }
               }
               if(this.selectedphonecountryname != 'it'){
                this.inputElem.setAttribute("maxlength",this.inputElem.placeholder.length);
               }
               this.inputElem.addEventListener('countrychange',this.onchangeCountry); 
               this.inputElem.addEventListener('change', this.updateInputValue);
               this.inputElem.addEventListener('keyup', this.updateInputValue);  
         })
             
        }); 
        
     }
     onlyNumberKey() {
      const inputVals= this.template.querySelector("[data-id=country]"); 
      inputVals.value = inputVals.value.replace(/[^0-9]/g, ''); 
  }
     validatephonenumber(){  
      const inputVals = this.template.querySelector("[data-id=country]");
      const ponedata = this.phoneData; 
       var errormessage= '';  
      inputVals.value = inputVals.value.trim(); 
      if(inputVals.value.length==0){
        errormessage = "Phone is required.";  
      }
      let countryCode = this.selectedphonecountryname;
      let areaCode;
			 //Defect 204525 START
       if(countryCode=='us'){
          areaCode = inputVals.value.match(/\d{3}/)[0];
       }
			
				let validateCountryArea = (countryCode == 'us' && areaCode === "227");
				 //Defect 204525 END	 
      // here, the index maps to the error code returned from getValidationError - see readme
      var errorMap = ["Invalid number.", "Invalid country code.", "Too short.", "Too long.", "Invalid number."];
      if(inputVals.value.trim()) {
        var errorCode = ponedata.getValidationError(); 
					if(!validateCountryArea) {
							if(!ponedata.isValidNumber()){	
									errormessage = errorMap[errorCode];  
									if(errorMap[errorCode] == undefined){
											errormessage = "Invalid number." 
									} 
							} 
					}
      }
        const SelectedCountryData = ponedata.getSelectedCountryData();  
        console.log('SelectedCountryData >'+JSON.stringify(SelectedCountryData));
        let data = {
              'SelectedCountryData' :SelectedCountryData,
              'Dialed' : "+"+SelectedCountryData.dialCode+inputVals.value,
              'Number' : inputVals.value,
              'isValidPhoneNumber' : ponedata.isValidNumber(),
              'errormessage':errormessage
        }  
        if(ponedata.defaultCountry=='ru'){
          var test = inputVals.value;
          var pattern1 = /(^\d{11}$)/;
          var pattern2 = /(^\d{10}$)/;
          if(test.match(pattern1) || test.match(pattern2)){
            data.isValidPhoneNumber=true;
            data.errormessage = '';
          }
        }else if(ponedata.defaultCountry=='lt'){
          var test2 = inputVals.value;
          var pattern3 = /(^\d{9}$)/;
          var pattern4 = /(^\d{8}$)/;
          if(test2.match(pattern3) || test2.match(pattern4)){
            data.isValidPhoneNumber=true;
            data.errormessage = '';
          }
        }
      const selectedEvent = new CustomEvent('phonevaluechange', {detail :data});
      //dispatching the custom event
      this.dispatchEvent(selectedEvent); 
     
     }
     updateInputValue = (event) => {   
      const inputVals = this.template.querySelector("[data-id=country]"); 
      if(inputVals.value != undefined && inputVals.value.length > 3){  
         var exampleNumber; 
         const selectedCountryData = this.phoneData.getSelectedCountryData(); 
         exampleNumber = this.intlTelInputUtils.formatNumber(this.phoneData.getNumber(),this.selectedphonecountryname,this.intlTelInputUtils.numberFormat.INTERNATIONAL);
         exampleNumber = exampleNumber.replace('+'+selectedCountryData.dialCode, '');
         exampleNumber = exampleNumber.replace("(","").replace(")","");
        /*if(exampleNumber.charAt(0) == "0"){
           exampleNumber = exampleNumber.substring(1,exampleNumber.length);
        }*/ 
        if(this.selectedphonecountryname == 'us' && exampleNumber != undefined && exampleNumber.length >= 12){
          var s = (""+exampleNumber).replace(/\D/g, '');
          var m = s.match(/^(\d{3})(\d{3})(\d{4})$/);
          exampleNumber = (!m) ? null :m[1] + " " + m[2] + "-" + m[3];
        }
          inputVals.value = exampleNumber;
        }  
    } 

    onchangeCountry = (event) => {    
          this.defaultphone = ''; 
          var inputVals = this.template.querySelector("[data-id=country]"); 
          inputVals.removeAttribute("maxlength");   
          this.phoneData.setPlaceholderNumberType("MOBILE"); 
          const SelectedCountryData =  this.phoneData.getSelectedCountryData();    
          console.log(JSON.stringify(SelectedCountryData));
          this.phoneData.setNumber("");
         
          this.phoneData.setCountry(SelectedCountryData.iso2);  
          this.selectedphonecountryname = SelectedCountryData.iso2;
          if(this.selectedphonecountryname == 'us'){
            inputVals.setAttribute("placeholder","201 555-0123");
          } 
          this.defalutlength = inputVals.placeholder.length; 
          if(this.selectedphonecountryname == 'kr'){
            inputVals.setAttribute("maxlength",13);
          }else if(this.selectedphonecountryname != 'it'){
            inputVals.setAttribute("maxlength",inputVals.placeholder.length);
          }
             
          let data = {
          'name' :SelectedCountryData.name
          }  
          const selectedEvent = new CustomEvent('countryvaluechange', {detail :data});
          //dispatching the custom event
          this.dispatchEvent(selectedEvent);
    } 

    @api
    handlePhoneError(errormessage,isfocused) { 
      let isfocusedva = isfocused;
        /* We are capitalising the input that's being pushed by the parent */
        const errorId = this.template.querySelector("[data-id=displayErrirId]");
        const inputValserrorcss = this.template.querySelector("[data-id=errorcss]"); 
        var inputVals= this.template.querySelector("[data-id=country]");  
       if(errormessage != ''){      
          inputValserrorcss.classList.add('slds-has-error'); 
          errorId.innerHTML = errormessage;   
         if(isfocusedva == 'false'){ 
            inputVals.focus();
            isfocusedva = 'true';
           }            
       }else{
          inputValserrorcss.classList.remove('slds-has-error'); 
          errorId.innerHTML = '';  
       }
       return isfocusedva;
    }
}