/**
 * MobiTrace Backend Integration Test Runner
 * Automated End-to-End API testing script using Node.js native fetch.
 */

const PORT = process.env.PORT || 5000;
const BASE_URL = `http://localhost:${PORT}/api/v1`;

const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  magenta: "\x1b[35m",
  bold: "\x1b[1m"
};

console.log(`${colors.cyan}${colors.bold}==============================================`);
console.log(`    MOBITRACE E2E INTEGRATION TEST RUNNER     `);
console.log(`==============================================${colors.reset}\n`);

async function runTests() {
  let userAToken = "";
  let userBToken = "";
  let adminToken = "";
  let deviceId = "";
  let secondDeviceId = "";
  let handshakeToken = "";
  let reportId = "";
  let shopId = "";

  const testUserA = {
    email: `seller_${Date.now()}@gmail.com`,
    phone: `017${Math.floor(10000000 + Math.random() * 90000000)}`,
    password: "password123",
    fullName: "Karim Rahman",
    role: "user"
  };

  const testUserB = {
    email: `buyer_${Date.now()}@gmail.com`,
    phone: `017${Math.floor(10000000 + Math.random() * 90000000)}`,
    password: "password123",
    fullName: "Abul Kashem",
    role: "user"
  };

  const testAdmin = {
    email: `admin_${Date.now()}@mobitrace.io`,
    phone: `017${Math.floor(10000000 + Math.random() * 90000000)}`,
    password: "adminpassword123",
    fullName: "System Admin",
    role: "admin"
  };

  const testShop = {
    email: `shop_${Date.now()}@gmail.com`,
    phone: `017${Math.floor(10000000 + Math.random() * 90000000)}`,
    password: "password123",
    fullName: "Rahim Mobile",
    role: "shop_owner",
    shopName: "Rahim Gadgets",
    licenseNumber: `LIC-${Date.now()}`,
    address: "Bashundhara Shopping Center",
    city: "Dhaka"
  };

  const testDevice = {
    imeiOne: Math.floor(100000000000000 + Math.random() * 900000000000000).toString(),
    imeiTwo: Math.floor(100000000000000 + Math.random() * 900000000000000).toString(),
    serialNumber: `SN-${Date.now()}`,
    brand: "Apple",
    model: "iPhone 15 Pro",
    color: "Natural Titanium",
    originalInvoiceUrl: "https://invoiceprovider.com/sample.pdf"
  };

  const testSecondDevice = {
    imeiOne: Math.floor(100000000000000 + Math.random() * 900000000000000).toString(),
    imeiTwo: Math.floor(100000000000000 + Math.random() * 900000000000000).toString(),
    serialNumber: `SN-SEC-${Date.now()}`,
    brand: "Samsung",
    model: "Galaxy S24 Ultra",
    color: "Titanium Yellow",
    originalInvoiceUrl: "https://invoiceprovider.com/sample.pdf"
  };

  async function request(endpoint, method, body = null, token = null) {
    const headers = { "Content-Type": "application/json" };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const options = { method, headers };
    if (body) {
      options.body = JSON.stringify(body);
    }

    const res = await fetch(`${BASE_URL}${endpoint}`, options);
    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch (e) {
      json = { error: text };
    }

    return { status: res.status, data: json };
  }

  // ----------------------------------------------------
  // TEST CASES
  // ----------------------------------------------------
  try {
    // 1. Health check
    console.log(`${colors.cyan}1. Checking server health...${colors.reset}`);
    const health = await request("/../../health", "GET");
    if (health.status === 200) {
      console.log(`   ${colors.green}✔ Health check passed: Status ${health.data.status}${colors.reset}`);
    } else {
      throw new Error(`Health check failed: Status ${health.status}`);
    }

    // 2. Register Seller (User A)
    console.log(`\n${colors.cyan}2. Registering User A (Seller)...${colors.reset}`);
    const regA = await request("/auth/register", "POST", testUserA);
    if (regA.status === 201) {
      console.log(`   ${colors.green}✔ User A Registered successfully!${colors.reset}`);
    } else {
      throw new Error(`Register User A failed: ${JSON.stringify(regA.data)}`);
    }

    // 3. Login User A
    console.log(`\n${colors.cyan}3. Logging in User A...${colors.reset}`);
    const logA = await request("/auth/login", "POST", {
      identifier: testUserA.email,
      password: testUserA.password
    });
    if (logA.status === 200 && logA.data.token) {
      userAToken = logA.data.token;
      console.log(`   ${colors.green}✔ User A Authenticated. Token fetched.${colors.reset}`);
    } else {
      throw new Error(`Login User A failed: ${JSON.stringify(logA.data)}`);
    }

    // 4. Register Buyer (User B)
    console.log(`\n${colors.cyan}4. Registering User B (Buyer)...${colors.reset}`);
    const regB = await request("/auth/register", "POST", testUserB);
    if (regB.status === 201) {
      console.log(`   ${colors.green}✔ User B Registered successfully!${colors.reset}`);
    } else {
      throw new Error(`Register User B failed: ${JSON.stringify(regB.data)}`);
    }

    // 5. Login User B
    console.log(`\n${colors.cyan}5. Logging in User B...${colors.reset}`);
    const logB = await request("/auth/login", "POST", {
      identifier: testUserB.email,
      password: testUserB.password
    });
    if (logB.status === 200 && logB.data.token) {
      userBToken = logB.data.token;
      console.log(`   ${colors.green}✔ User B Authenticated. Token fetched.${colors.reset}`);
    } else {
      throw new Error(`Login User B failed: ${JSON.stringify(logB.data)}`);
    }

    // 6. Register Admin
    console.log(`\n${colors.cyan}6. Registering System Admin...${colors.reset}`);
    const regAdmin = await request("/auth/register", "POST", testAdmin);
    if (regAdmin.status === 201) {
      console.log(`   ${colors.green}✔ Admin registered successfully!${colors.reset}`);
    } else {
      throw new Error(`Admin registration failed: ${JSON.stringify(regAdmin.data)}`);
    }

    // 7. Login Admin
    console.log(`\n${colors.cyan}7. Logging in Admin...${colors.reset}`);
    const logAdmin = await request("/auth/login", "POST", {
      identifier: testAdmin.email,
      password: testAdmin.password
    });
    if (logAdmin.status === 200 && logAdmin.data.token) {
      adminToken = logAdmin.data.token;
      console.log(`   ${colors.green}✔ Admin Authenticated.${colors.reset}`);
    } else {
      throw new Error(`Admin login failed: ${JSON.stringify(logAdmin.data)}`);
    }

    // 8. Register Shop Owner
    console.log(`\n${colors.cyan}8. Registering Shop Owner (requires verification)...${colors.reset}`);
    const regShop = await request("/auth/register", "POST", testShop);
    if (regShop.status === 201) {
      console.log(`   ${colors.green}✔ Shop owner registered!${colors.reset}`);
    } else {
      throw new Error(`Shop owner registration failed: ${JSON.stringify(regShop.data)}`);
    }

    // 9. Fetch Shops & Verify Shop
    console.log(`\n${colors.cyan}9. Verifying Shop as Admin...${colors.reset}`);
    const listShops = await request("/auth/shops", "GET");
    const registeredShop = listShops.data.find(s => s.licenseNumber === testShop.licenseNumber);
    if (registeredShop) {
      shopId = registeredShop.id;
      const verifyRes = await request(`/auth/shops/${shopId}/verify`, "POST", {}, adminToken);
      if (verifyRes.status === 200 && verifyRes.data.shop.isTrusted) {
        console.log(`   ${colors.green}✔ Shop Rahim Gadgets verified by Admin successfully!${colors.reset}`);
      } else {
        throw new Error(`Shop verification failed: ${JSON.stringify(verifyRes.data)}`);
      }
    } else {
      throw new Error("Could not find registered shop in list");
    }

    // 10. User A Registers Device 1
    console.log(`\n${colors.cyan}10. User A registering Device 1 (iPhone)...${colors.reset}`);
    const regDev1 = await request("/devices/register", "POST", testDevice, userAToken);
    if (regDev1.status === 201) {
      deviceId = regDev1.data.device.id;
      console.log(`   ${colors.green}✔ Device registered! ID: ${deviceId}${colors.reset}`);
    } else {
      throw new Error(`Device registration failed: ${JSON.stringify(regDev1.data)}`);
    }

    // 11. User A Registers Device 2
    console.log(`\n${colors.cyan}11. User A registering Device 2 (Samsung)...${colors.reset}`);
    const regDev2 = await request("/devices/register", "POST", testSecondDevice, userAToken);
    if (regDev2.status === 201) {
      secondDeviceId = regDev2.data.device.id;
      console.log(`   ${colors.green}✔ Device 2 registered! ID: ${secondDeviceId}${colors.reset}`);
    } else {
      throw new Error(`Device 2 registration failed: ${JSON.stringify(regDev2.data)}`);
    }

    // 12. Public search clean device
    console.log(`\n${colors.cyan}12. Public IMEI Search (Clean device)...${colors.reset}`);
    const searchClean = await request(`/devices/search/${testDevice.imeiOne}`, "GET");
    if (searchClean.status === 200 && searchClean.data.status === "clean") {
      console.log(`   ${colors.green}✔ Search verified clean status successfully.${colors.reset}`);
    } else {
      throw new Error(`Clean search failed: ${JSON.stringify(searchClean.data)}`);
    }

    // 13. User A Reports Device 1 Stolen
    console.log(`\n${colors.cyan}13. User A reporting Device 1 as STOLEN...${colors.reset}`);
    const stolenReport = {
      deviceId,
      incidentTime: new Date().toISOString(),
      incidentLocation: "Dhanmondi, Dhaka",
      latitude: 23.7461,
      longitude: 90.3742,
      policeGdNumber: "GD-7721-DHANMONDI",
      gdCopyUrl: "https://policeportal.gov.bd/gd-copies/7721.pdf",
      rewardOffered: 200,
      status: "stolen"
    };
    const repRes = await request("/reports/stolen", "POST", stolenReport, userAToken);
    if (repRes.status === 201) {
      reportId = repRes.data.report.id;
      console.log(`   ${colors.green}✔ Theft report filed! Report ID: ${reportId}${colors.reset}`);
    } else {
      throw new Error(`Filing theft report failed: ${JSON.stringify(repRes.data)}`);
    }

    // 14. Public search stolen device (Confirm warning alert)
    console.log(`\n${colors.cyan}14. Public IMEI Search (Stolen device)...${colors.reset}`);
    const searchStolen = await request(`/devices/search/${testDevice.imeiOne}`, "GET");
    if (searchStolen.status === 200 && searchStolen.data.status === "stolen") {
      console.log(`   ${colors.green}✔ Warning verified! Phone flag correctly updated to stolen.${colors.reset}`);
    } else {
      throw new Error(`Stolen search verification failed: ${JSON.stringify(searchStolen.data)}`);
    }

    // 15. Export Police GD Report
    console.log(`\n${colors.cyan}15. Exporting Case Report for Police...${colors.reset}`);
    const exportRes = await request(`/reports/${reportId}/export`, "GET", null, userAToken);
    if (exportRes.status === 200 && exportRes.data.documentTitle) {
      console.log(`   ${colors.green}✔ Verified Case report generated successfully.${colors.reset}`);
    } else {
      throw new Error(`GD Report export failed: ${JSON.stringify(exportRes.data)}`);
    }

    // 16. Retrieve Device Search activity logs (Confirm log registered Dhanmondi query)
    console.log(`\n${colors.cyan}16. Retrieve Device Search Logs...${colors.reset}`);
    const logsRes = await request(`/devices/${deviceId}/search-logs`, "GET", null, userAToken);
    if (logsRes.status === 200 && logsRes.data.logs.length > 0) {
      console.log(`   ${colors.green}✔ Logs retrieved. Found ${logsRes.data.logs.length} search queries logged.${colors.reset}`);
    } else {
      throw new Error(`Fetching search logs failed: ${JSON.stringify(logsRes.data)}`);
    }

    // 17. Ownership Transfer Handshake: Initiate
    console.log(`\n${colors.cyan}17. User A initiating transfer of Device 2 (Samsung) to User B...${colors.reset}`);
    const initTransfer = await request("/devices/transfer/initiate", "POST", {
      deviceId: secondDeviceId,
      receiverEmailOrPhone: testUserB.email
    }, userAToken);

    if (initTransfer.status === 201 && initTransfer.data.handshakeToken) {
      handshakeToken = initTransfer.data.handshakeToken;
      console.log(`   ${colors.green}✔ Transfer token issued: ${handshakeToken}${colors.reset}`);
    } else {
      throw new Error(`Initiating transfer failed: ${JSON.stringify(initTransfer.data)}`);
    }

    // 18. Ownership Transfer Handshake: Complete (User B claims it)
    console.log(`\n${colors.cyan}18. User B accepting ownership transfer via Token...${colors.reset}`);
    const compTransfer = await request("/devices/transfer/complete", "POST", {
      handshakeToken
    }, userBToken);

    if (compTransfer.status === 200) {
      console.log(`   ${colors.green}✔ Transfer completed! User B is now the registered owner.${colors.reset}`);
    } else {
      throw new Error(`Completing transfer failed: ${JSON.stringify(compTransfer.data)}`);
    }

    // 19. Confirm User B owns Device 2 now
    console.log(`\n${colors.cyan}19. Query User B registered devices list...${colors.reset}`);
    const userBDevices = await request("/devices/my", "GET", null, userBToken);
    const hasDevice = userBDevices.data.some(d => d.id === secondDeviceId);
    if (userBDevices.status === 200 && hasDevice) {
      console.log(`   ${colors.green}✔ Transfer confirmed in DB. Device belongs to User B.${colors.reset}`);
    } else {
      throw new Error(`Ownership confirmation failed. Devices list: ${JSON.stringify(userBDevices.data)}`);
    }

    // 20. Confirm Admin can trigger AI Fraud scan
    console.log(`\n${colors.cyan}20. Admin triggering AI Fraud scans...${colors.reset}`);
    const fraudRes = await request("/reports/admin/fraud", "GET", null, adminToken);
    if (fraudRes.status === 200 && Array.isArray(fraudRes.data.alerts)) {
      console.log(`   ${colors.green}✔ AI Fraud scanner operational. Active alerts fetched: ${colors.bold}${fraudRes.data.alerts.length}${colors.reset}`);
    } else {
      throw new Error(`AI Fraud scans failed: ${JSON.stringify(fraudRes.data)}`);
    }

    console.log(`\n${colors.green}${colors.bold}==============================================`);
    console.log("       ALL INTEGRATION TESTS PASSED (20/20)   ");
    console.log(`==============================================${colors.reset}\n`);

  } catch (error) {
    console.error(`\n${colors.red}${colors.bold}❌ TEST RUNNER HALTED: ${error.message}${colors.reset}`);
    process.exit(1);
  }
}

runTests();
