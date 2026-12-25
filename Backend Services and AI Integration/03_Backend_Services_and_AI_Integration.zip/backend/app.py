from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from firebase_config import init_firebase
from routes.health_routes import health_bp
from routes.auth_routes import auth_bp
from routes.activity_routes import activity_bp
from routes.insights_routes import insights_bp
from routes.demo_routes import demo_bp


def create_app() -> Flask:
    app = Flask(__name__)
    app.config["SECRET_KEY"] = Config.SECRET_KEY

    CORS(
        app,
        resources={r"/api/*": {"origins": Config.CORS_ORIGINS}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    )

    init_firebase()

    app.register_blueprint(health_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(activity_bp)
    app.register_blueprint(insights_bp)
    app.register_blueprint(demo_bp)

    @app.route("/", methods=["GET"])
    def root():
        return jsonify({
            "name": "EcoTrack API",
            "version": "1.0.0",
            "health": "/api/health",
        }), 200

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Endpoint not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return jsonify({"error": "HTTP method not allowed."}), 405

    @app.errorhandler(500)
    def internal_error(_err):
        return jsonify({"error": "Internal server error occurred."}), 500

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=Config.PORT, debug=Config.DEBUG)
