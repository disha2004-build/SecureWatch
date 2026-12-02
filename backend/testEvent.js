
async function testThreatDetection() {
    const testIP = "203.0.113.25";

    console.log("Starting failed login detection test...\n");

    for (let i = 1; i <= 5; i++) {
        try {
            const response = await fetch(
                "http://localhost:5000/api/security-events",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        eventType: "LOGIN_FAILED",
                        username: "test_admin",
                        ipAddress: testIP,
                        status: "FAILED",
                        description: `Simulated failed login attempt ${i}`,
                        severity: "LOW"
                    })
                }
            );

            const data = await response.json();

            console.log(`Attempt ${i}:`);
            console.log("Severity:", data.severity);
            console.log("Detection:", data.detection);
            console.log("-------------------------");

            if (!response.ok) {
                console.log("Request failed:", data.message);
                break;
            }

        } catch (error) {
            console.error("Error:", error.message);
            break;
        }
    }

    console.log("\nThreat detection test completed!");
}

testThreatDetection();
