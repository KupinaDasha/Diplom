from flask import Flask

application = Flask(__name__)

@application.route("/")
def hello():
    return "<h1 style='color:#9b4d96'>Глянец работает!</h1><p>Flask успешно запущен на хостинге Reg.ru</p>"

if __name__ == "__main__":
    application.run(host="0.0.0.0")
