import os
import psycopg2
from psycopg2 import sql

def check_db_connection():
    """Check if Postgres database connection is working."""
    
    db_config = {
        'dbname': os.getenv('POSTGRES_DB', 'djgo'),
        'user': os.getenv('POSTGRES_USER', 'postgres'),
        'password': os.getenv('POSTGRES_PASSWORD', '020910'),
        'host': os.getenv('POSTGRES_HOST', '127.0.0.1'),
        'port': os.getenv('POSTGRES_PORT', '5432'),
        'connect_timeout': 5
    }
    
    conn = None
    try:
        print("Attempting to connect to Postgres...")
        print(f"  Host: {db_config['host']}")
        print(f"  Port: {db_config['port']}")
        print(f"  Database: {db_config['dbname']}")
        print(f"  User: {db_config['user']}")
        print()
        
        conn = psycopg2.connect(**db_config)
        cur = conn.cursor()
        
        # Check if database exists
        cur.execute("SELECT datname FROM pg_database WHERE datname=%s", (db_config['dbname'],))
        db_exists = cur.fetchone() is not None
        
        # Get server version
        cur.execute("SELECT version();")
        version = cur.fetchone()[0]
        
        # Get list of tables in current database
        cur.execute("""
            SELECT table_name FROM information_schema.tables 
            WHERE table_schema = 'public'
        """)
        tables = cur.fetchall()
        
        cur.close()
        conn.close()
        
        print("✓ Successfully connected to Postgres!")
        print(f"✓ Database '{db_config['dbname']}' exists: {db_exists}")
        print(f"✓ Server version: {version.split(',')[0]}")
        print(f"✓ Tables in database: {len(tables)}")
        if tables:
            for table in tables:
                print(f"  - {table[0]}")
        else:
            print("  (no tables yet)")
        
        return True
        
    except psycopg2.OperationalError as e:
        print("✗ Connection failed (Operational Error):")
        print(f"  {e}")
        return False
    except Exception as e:
        print("✗ Connection failed (General Error):")
        print(f"  {type(e).__name__}: {e}")
        return False

if __name__ == '__main__':
    success = check_db_connection()
    exit(0 if success else 1)
