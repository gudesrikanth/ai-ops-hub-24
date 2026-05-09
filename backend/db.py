"""MongoDB client (motor) and collections used across the app."""
import os

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorCollection, AsyncIOMotorDatabase

_mongo_url: str = os.environ["MONGO_URL"]
_db_name: str = os.environ.get("DB_NAME", "ai_ops_hub")

client: AsyncIOMotorClient = AsyncIOMotorClient(_mongo_url)
db: AsyncIOMotorDatabase = client[_db_name]

# Collections
users: AsyncIOMotorCollection = db["users"]
threads: AsyncIOMotorCollection = db["threads"]                 # one per (user, module, thread_id)
messages: AsyncIOMotorCollection = db["messages"]               # chat messages per thread
resumes: AsyncIOMotorCollection = db["resumes"]                 # resume optimizer runs
arch_reviews: AsyncIOMotorCollection = db["architecture_reviews"]  # architecture reviewer runs
documents: AsyncIOMotorCollection = db["documents"]             # uploaded files (metadata only)
requests_log: AsyncIOMotorCollection = db["requests"]           # per-request observability


async def ensure_indexes() -> None:
    """Create indexes used by hot query paths."""
    await threads.create_index([("user_id", 1), ("module", 1), ("updated_at", -1)])
    await messages.create_index([("thread_id", 1), ("created_at", 1)])
    await documents.create_index([("user_id", 1), ("created_at", -1)])
    await requests_log.create_index([("user_id", 1), ("created_at", -1)])
    await users.create_index("email", unique=True)
