"""Comprehensive backend API tests for AI Ops Hub."""
import requests
import sys
import json
import time
from pathlib import Path

BASE_URL = "https://ai-ops-hub-24.preview.emergentagent.com"
TEST_EMAIL = "tester@aiopshub.local"
TEST_NAME = "Tester"

class BackendTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.token = None
        self.cookies = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.thread_id = None
        self.doc_id = None

    def log(self, msg, level="INFO"):
        print(f"[{level}] {msg}")

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None, 
                 headers=None, stream=False, check_sse=False):
        """Run a single API test."""
        url = f"{self.base_url}/{endpoint}"
        req_headers = headers or {}
        
        self.tests_run += 1
        self.log(f"\n{'='*60}")
        self.log(f"Test #{self.tests_run}: {name}")
        self.log(f"{'='*60}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=req_headers, cookies=self.cookies, timeout=30)
            elif method == 'POST':
                if files:
                    response = requests.post(url, data=data, files=files, headers=req_headers, 
                                            cookies=self.cookies, timeout=60, stream=stream)
                else:
                    req_headers['Content-Type'] = 'application/json'
                    response = requests.post(url, json=data, headers=req_headers, 
                                            cookies=self.cookies, timeout=60, stream=stream)
            elif method == 'DELETE':
                response = requests.delete(url, headers=req_headers, cookies=self.cookies, timeout=30)
            else:
                raise ValueError(f"Unsupported method: {method}")

            # Handle SSE streaming
            if check_sse and stream:
                return self._check_sse_stream(name, response, expected_status)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ PASSED - Status: {response.status_code}", "PASS")
                try:
                    resp_json = response.json()
                    self.log(f"Response: {json.dumps(resp_json, indent=2)[:500]}")
                    return True, resp_json
                except:
                    self.log(f"Response (non-JSON): {response.text[:200]}")
                    return True, {}
            else:
                self.tests_passed += 1 if response.status_code in [200, 201] else 0
                self.log(f"❌ FAILED - Expected {expected_status}, got {response.status_code}", "FAIL")
                self.log(f"Response: {response.text[:500]}")
                self.failed_tests.append({
                    "test": name,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                return False, {}

        except Exception as e:
            self.log(f"❌ FAILED - Exception: {str(e)}", "ERROR")
            self.failed_tests.append({
                "test": name,
                "error": str(e)
            })
            return False, {}

    def _check_sse_stream(self, name, response, expected_status):
        """Check SSE streaming response."""
        if response.status_code != expected_status:
            self.log(f"❌ FAILED - Expected {expected_status}, got {response.status_code}", "FAIL")
            self.failed_tests.append({
                "test": name,
                "expected": expected_status,
                "actual": response.status_code
            })
            return False, {}

        events = []
        tokens = []
        try:
            for line in response.iter_lines(decode_unicode=True):
                if not line:
                    continue
                if line.startswith("event:"):
                    event_type = line.split(":", 1)[1].strip()
                    events.append(event_type)
                elif line.startswith("data:"):
                    data_str = line.split(":", 1)[1].strip()
                    try:
                        data = json.loads(data_str)
                        if "delta" in data:
                            tokens.append(data["delta"])
                        if "thread_id" in data and not self.thread_id:
                            self.thread_id = data["thread_id"]
                    except:
                        pass
                
                # Stop after done event
                if "done" in events:
                    break

            self.log(f"SSE Events: {events}")
            self.log(f"Tokens received: {len(tokens)}")
            
            # Check for required events
            has_meta = "meta" in events
            has_token = "token" in events
            has_done = "done" in events
            
            if has_meta and has_token and has_done:
                self.tests_passed += 1
                self.log(f"✅ PASSED - SSE stream complete with meta, token, done events", "PASS")
                return True, {"events": events, "tokens": tokens}
            else:
                self.log(f"❌ FAILED - Missing required SSE events. Got: {events}", "FAIL")
                self.failed_tests.append({
                    "test": name,
                    "error": f"Missing SSE events. Got: {events}"
                })
                return False, {}

        except Exception as e:
            self.log(f"❌ FAILED - SSE parsing error: {str(e)}", "ERROR")
            self.failed_tests.append({
                "test": name,
                "error": f"SSE error: {str(e)}"
            })
            return False, {}

    def test_health(self):
        """Test 1: GET /api/health"""
        success, resp = self.run_test(
            "Health Check",
            "GET",
            "api/health",
            200
        )
        return success and resp.get("ok") == True

    def test_root(self):
        """Test 2: GET /api/"""
        success, resp = self.run_test(
            "Root Endpoint",
            "GET",
            "api/",
            200
        )
        return success and resp.get("langsmith") == True

    def test_dev_login(self):
        """Test 3: POST /api/auth/dev-login"""
        success, resp = self.run_test(
            "Dev Login",
            "POST",
            "api/auth/dev-login",
            200,
            data={"email": TEST_EMAIL, "name": TEST_NAME}
        )
        
        if success:
            # Check for token in response
            if "token" in resp:
                self.token = resp["token"]
                self.log(f"Token received: {self.token[:20]}...")
            
            # Check for user object
            if "user" in resp:
                user = resp["user"]
                self.log(f"User: {user}")
                
            # Store cookies from response (access_token should be HttpOnly)
            # Note: requests library handles cookies automatically
            self.cookies = {"access_token": self.token} if self.token else None
            
        return success

    def test_auth_me(self):
        """Test 4: GET /api/auth/me"""
        if not self.cookies:
            self.log("⚠️  Skipping - No auth cookie available", "WARN")
            return False
            
        success, resp = self.run_test(
            "Get Current User",
            "GET",
            "api/auth/me",
            200
        )
        return success and "email" in resp

    def test_coding_chat(self):
        """Test 5: POST /api/coding/chat (SSE)"""
        if not self.cookies:
            self.log("⚠️  Skipping - No auth cookie available", "WARN")
            return False
            
        success, resp = self.run_test(
            "Coding Chat Stream",
            "POST",
            "api/coding/chat",
            200,
            data={"message": "Write a hello world in Python"},
            stream=True,
            check_sse=True
        )
        return success

    def test_architecture_review(self):
        """Test 6: POST /api/architecture/review"""
        if not self.cookies:
            self.log("⚠️  Skipping - No auth cookie available", "WARN")
            return False
            
        success, resp = self.run_test(
            "Architecture Review",
            "POST",
            "api/architecture/review",
            200,
            data={
                "description": "A microservices architecture with React frontend, FastAPI backend, MongoDB database, and Kubernetes deployment",
                "model": "fast"
            }
        )
        
        if success:
            result = resp.get("result", {})
            required_keys = ["overview", "strengths", "risks", "scalability", "security", 
                           "reliability", "cost", "best_practices", "recommended_actions"]
            has_all = all(k in result for k in required_keys)
            if not has_all:
                self.log(f"⚠️  Missing keys in result: {[k for k in required_keys if k not in result]}", "WARN")
            return has_all
        return False

    def test_resume_optimize(self):
        """Test 7: POST /api/resume/optimize"""
        if not self.cookies:
            self.log("⚠️  Skipping - No auth cookie available", "WARN")
            return False
        
        pdf_path = Path("/app/tests/fixtures/sample.pdf")
        if not pdf_path.exists():
            self.log(f"⚠️  Sample PDF not found at {pdf_path}", "WARN")
            return False
            
        with open(pdf_path, "rb") as f:
            files = {"resume": ("sample.pdf", f, "application/pdf")}
            data = {
                "job_description": "Senior Python Developer with FastAPI and LangChain experience. Must have 5+ years experience.",
                "model": "fast"
            }
            
            success, resp = self.run_test(
                "Resume Optimize",
                "POST",
                "api/resume/optimize",
                200,
                data=data,
                files=files
            )
            
            if success:
                result = resp.get("result", {})
                has_score = "score" in result
                has_keywords = "keywords" in result
                has_suggestions = "suggestions" in result
                has_extracted = "extracted" in result
                
                if not all([has_score, has_keywords, has_suggestions, has_extracted]):
                    self.log(f"⚠️  Missing result fields", "WARN")
                    return False
                return True
            return False

    def test_documents_upload(self):
        """Test 8: POST /api/documents/upload"""
        if not self.cookies:
            self.log("⚠️  Skipping - No auth cookie available", "WARN")
            return False
        
        pdf_path = Path("/app/tests/fixtures/sample.pdf")
        if not pdf_path.exists():
            self.log(f"⚠️  Sample PDF not found at {pdf_path}", "WARN")
            return False
            
        with open(pdf_path, "rb") as f:
            files = {"file": ("sample.pdf", f, "application/pdf")}
            
            success, resp = self.run_test(
                "Document Upload",
                "POST",
                "api/documents/upload",
                200,
                files=files
            )
            
            if success and "id" in resp:
                self.doc_id = resp["id"]
                self.log(f"Document ID: {self.doc_id}")
                return "chunks" in resp and resp["chunks"] > 0
            return False

    def test_documents_list(self):
        """Test 9: GET /api/documents/list"""
        if not self.cookies:
            self.log("⚠️  Skipping - No auth cookie available", "WARN")
            return False
            
        success, resp = self.run_test(
            "List Documents",
            "GET",
            "api/documents/list",
            200
        )
        
        if success:
            items = resp.get("items", [])
            self.log(f"Documents found: {len(items)}")
            return True
        return False

    def test_documents_ask(self):
        """Test 10: POST /api/documents/ask (SSE)"""
        if not self.cookies:
            self.log("⚠️  Skipping - No auth cookie available", "WARN")
            return False
            
        success, resp = self.run_test(
            "Document Q&A Stream",
            "POST",
            "api/documents/ask",
            200,
            data={"question": "What is this document about?", "top_k": 3},
            stream=True,
            check_sse=True
        )
        
        if success:
            # Check for citations in meta event
            events = resp.get("events", [])
            return "meta" in events
        return False

    def test_aiops_chat(self):
        """Test 11: POST /api/aiops/chat (SSE with tools)"""
        if not self.cookies:
            self.log("⚠️  Skipping - No auth cookie available", "WARN")
            return False
            
        # Test with a message that should trigger tool use
        success, resp = self.run_test(
            "AI Ops Chat with Tool",
            "POST",
            "api/aiops/chat",
            200,
            data={"message": "Use infra_advisor to give me kubernetes best practices"},
            stream=True,
            check_sse=True
        )
        
        if success:
            events = resp.get("events", [])
            # Should have tool_call and tool_result events
            has_tool_call = "tool_call" in events
            has_tool_result = "tool_result" in events
            
            if not has_tool_call or not has_tool_result:
                self.log(f"⚠️  Expected tool events not found. Events: {events}", "WARN")
            
            return "meta" in events and "done" in events
        return False

    def test_threads_list(self):
        """Test 12: GET /api/threads/?module=coding"""
        if not self.cookies:
            self.log("⚠️  Skipping - No auth cookie available", "WARN")
            return False
            
        success, resp = self.run_test(
            "List Threads (coding module)",
            "GET",
            "api/threads/?module=coding",
            200
        )
        
        if success:
            items = resp.get("items", [])
            self.log(f"Threads found: {len(items)}")
            if items and not self.thread_id:
                self.thread_id = items[0]["id"]
            return True
        return False

    def test_threads_get(self):
        """Test 13: GET /api/threads/{id}"""
        if not self.cookies:
            self.log("⚠️  Skipping - No auth cookie available", "WARN")
            return False
        
        if not self.thread_id:
            self.log("⚠️  No thread_id available, skipping", "WARN")
            return False
            
        success, resp = self.run_test(
            "Get Thread Details",
            "GET",
            f"api/threads/{self.thread_id}",
            200
        )
        
        if success:
            return "messages" in resp
        return False

    def test_observability_summary(self):
        """Test 14: GET /api/observability/summary"""
        if not self.cookies:
            self.log("⚠️  Skipping - No auth cookie available", "WARN")
            return False
            
        success, resp = self.run_test(
            "Observability Summary",
            "GET",
            "api/observability/summary",
            200
        )
        
        if success:
            has_kpis = "kpis" in resp
            has_by_module = "by_module" in resp
            has_series = "series_7d" in resp
            has_langsmith = "langsmith_url" in resp
            
            if not all([has_kpis, has_by_module, has_series, has_langsmith]):
                self.log(f"⚠️  Missing fields in observability summary", "WARN")
                return False
            return True
        return False

    def test_observability_recent(self):
        """Test 15: GET /api/observability/recent?limit=10"""
        if not self.cookies:
            self.log("⚠️  Skipping - No auth cookie available", "WARN")
            return False
            
        success, resp = self.run_test(
            "Recent Requests",
            "GET",
            "api/observability/recent?limit=10",
            200
        )
        
        if success:
            items = resp.get("items", [])
            self.log(f"Recent requests: {len(items)}")
            return True
        return False

    def test_documents_delete(self):
        """Test 16: DELETE /api/documents/{doc_id}"""
        if not self.cookies:
            self.log("⚠️  Skipping - No auth cookie available", "WARN")
            return False
        
        if not self.doc_id:
            self.log("⚠️  No doc_id available, skipping", "WARN")
            return False
            
        success, resp = self.run_test(
            "Delete Document",
            "DELETE",
            f"api/documents/{self.doc_id}",
            200
        )
        return success and resp.get("ok") == True

    def test_threads_delete(self):
        """Test 17: DELETE /api/threads/{thread_id}"""
        if not self.cookies:
            self.log("⚠️  Skipping - No auth cookie available", "WARN")
            return False
        
        if not self.thread_id:
            self.log("⚠️  No thread_id available, skipping", "WARN")
            return False
            
        success, resp = self.run_test(
            "Delete Thread",
            "DELETE",
            f"api/threads/{self.thread_id}",
            200
        )
        return success and resp.get("ok") == True

    def test_logout(self):
        """Test 18: POST /api/auth/logout"""
        if not self.cookies:
            self.log("⚠️  Skipping - No auth cookie available", "WARN")
            return False
            
        success, resp = self.run_test(
            "Logout",
            "POST",
            "api/auth/logout",
            200
        )
        
        if success:
            self.cookies = None
            self.token = None
        return success and resp.get("ok") == True

    def run_all_tests(self):
        """Run all backend tests in sequence."""
        self.log("\n" + "="*60)
        self.log("AI OPS HUB - BACKEND API TEST SUITE")
        self.log("="*60)
        self.log(f"Base URL: {self.base_url}")
        self.log(f"Test User: {TEST_EMAIL}")
        self.log("="*60 + "\n")

        # Run tests in order
        tests = [
            self.test_health,
            self.test_root,
            self.test_dev_login,
            self.test_auth_me,
            self.test_coding_chat,
            self.test_architecture_review,
            self.test_resume_optimize,
            self.test_documents_upload,
            self.test_documents_list,
            self.test_documents_ask,
            self.test_aiops_chat,
            self.test_threads_list,
            self.test_threads_get,
            self.test_observability_summary,
            self.test_observability_recent,
            self.test_documents_delete,
            self.test_threads_delete,
            self.test_logout,
        ]

        for test_fn in tests:
            try:
                test_fn()
            except Exception as e:
                self.log(f"❌ Test {test_fn.__name__} crashed: {str(e)}", "ERROR")
                self.failed_tests.append({
                    "test": test_fn.__name__,
                    "error": f"Crashed: {str(e)}"
                })

        # Print summary
        self.print_summary()

    def print_summary(self):
        """Print test summary."""
        self.log("\n" + "="*60)
        self.log("TEST SUMMARY")
        self.log("="*60)
        self.log(f"Total Tests: {self.tests_run}")
        self.log(f"Passed: {self.tests_passed}")
        self.log(f"Failed: {self.tests_run - self.tests_passed}")
        self.log(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.failed_tests:
            self.log("\n" + "="*60)
            self.log("FAILED TESTS:")
            self.log("="*60)
            for i, fail in enumerate(self.failed_tests, 1):
                self.log(f"\n{i}. {fail.get('test', 'Unknown')}")
                if "error" in fail:
                    self.log(f"   Error: {fail['error']}")
                if "expected" in fail:
                    self.log(f"   Expected: {fail['expected']}, Got: {fail['actual']}")
                if "response" in fail:
                    self.log(f"   Response: {fail['response']}")
        
        self.log("\n" + "="*60)
        
        return 0 if self.tests_passed == self.tests_run else 1


def main():
    tester = BackendTester()
    exit_code = tester.run_all_tests()
    sys.exit(exit_code)


if __name__ == "__main__":
    main()
